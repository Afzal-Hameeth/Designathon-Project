"""Lists action items across circulars and applies updates from compliance officers.

Status moves forward one step at a time: open -> in_progress -> submitted (for verification) -> done. A submitted
action can be sent back to in_progress, and any action that is not done can be cancelled. Owners are looked up
among the responsible owners in the database so the stored owner snapshot stays current. Each change is written
to the audit trail under the name of the signed-in person.

Everyone signed in sees and changes every action.
"""

from database.models import ActionItem, ActionStatus, Circular, UserAccount
from repositories import action_plan_repository, audit_repository, owner_repository
from schemas.action_api import ActionOut, ActionUpdateIn
from schemas.action_plan_api import ActionItemOut
from schemas.finding_api import CircularBriefOut

ALLOWED_TRANSITIONS = {
    ActionStatus.OPEN: {ActionStatus.IN_PROGRESS, ActionStatus.CANCELLED},
    ActionStatus.IN_PROGRESS: {ActionStatus.SUBMITTED, ActionStatus.CANCELLED},
    ActionStatus.SUBMITTED: {ActionStatus.DONE, ActionStatus.IN_PROGRESS, ActionStatus.CANCELLED},
    ActionStatus.DONE: set(),
    ActionStatus.CANCELLED: set(),
}


class ActionNotFoundError(LookupError):
    pass


class InvalidActionUpdateError(ValueError):
    pass


def _action_out(item: ActionItem, circular: Circular) -> ActionOut:
    return ActionOut(**ActionItemOut.model_validate(item).model_dump(), circular=CircularBriefOut.model_validate(circular))


async def list_actions() -> list[ActionOut]:
    items = await action_plan_repository.items_by_circular()
    circulars = {circular.id: circular for circular in await Circular.filter(id__in=list(items))}
    return [_action_out(item, circulars[circular_id]) for circular_id, group in items.items() for item in group]


async def _find(code: str) -> tuple[ActionItem, int]:
    found = await action_plan_repository.get_item(code)
    if found is None:
        raise ActionNotFoundError(f"Action {code} not found")
    return found


async def get_action(code: str) -> ActionOut:
    item, circular_id = await _find(code)
    return _action_out(item, await Circular.get(id=circular_id))


def _owner_name(owner: dict | None) -> str:
    return (owner or {}).get("name") or "no owner"


async def update(code: str, update: ActionUpdateIn, user: UserAccount) -> ActionOut:
    item, circular_id = await _find(code)
    if item.status in (ActionStatus.DONE, ActionStatus.CANCELLED):
        raise InvalidActionUpdateError(f"{item.code} is {item.status.value} and can no longer be changed")
    actor = user.name
    target = f"{item.code} · {item.title}"
    changes: list[tuple[str, str]] = []

    if update.status is not None and update.status != item.status:
        if update.status not in ALLOWED_TRANSITIONS[item.status]:
            raise InvalidActionUpdateError(f"{item.code} cannot move from {item.status.value} to {update.status.value}")
        changes.append(("Changed action status", f"{item.status.value} → {update.status.value}"))
        item.status = update.status

    if update.owner_id is not None and update.owner_id != item.owner_id:
        owner = await owner_repository.get_owner(update.owner_id)
        if owner is None:
            raise InvalidActionUpdateError(f"Owner {update.owner_id} is not an active responsible owner")
        changes.append(("Reassigned action owner", f"{_owner_name(item.owner)} → {_owner_name(owner)}"))
        item.owner_id, item.owner = update.owner_id, owner

    if update.due_date is not None and update.due_date != item.due_date:
        changes.append(("Changed target date", f"{item.due_date.isoformat()} → {update.due_date.isoformat()}"))
        item.due_date = update.due_date
        item.due_date_basis = f"Set by {actor}"

    for field_name in ("title", "description"):
        value = getattr(update, field_name)
        if value is not None and value.strip() and value != getattr(item, field_name):
            changes.append(("Edited action", f"Updated the {field_name}"))
            setattr(item, field_name, value)

    if not changes:
        raise InvalidActionUpdateError("Nothing to update")
    await item.save()

    comment = (update.comment or "").strip()
    for action, detail in changes:
        await audit_repository.add(actor, action, target, f"{detail}. {comment}" if comment else detail, circular_id)
    return _action_out(item, await Circular.get(id=circular_id))
