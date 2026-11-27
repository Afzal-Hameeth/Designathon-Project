import { useState } from 'react'
import { adminDocs, seedJobs } from '../data/seed'

// Mocked: the company graph is loaded from files by the backend, but there is no API to upload or
// remove individual source documents yet. Node counts come from useGraphSummary instead.
export function useKnowledgeSources() {
  const [docs, setDocs] = useState(adminDocs)
  const [jobs, setJobs] = useState(seedJobs)
  return { docs, setDocs, jobs, setJobs }
}
