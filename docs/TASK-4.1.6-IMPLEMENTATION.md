# Task 4.1.6 Implementation: Project Query Scoping and Organization-Based Invalidation

## Summary

Task 4.1.6 ensures that project Query keys and requests are properly scoped to the active organization and that project data is invalidated when the user switches organizations. This prevents data leakage between workspaces and ensures the UI stays in sync.

## Implementation

### 1. Query Key Scoping (Already In Place)

All project queries include the organization ID as part of their key:

**List projects:**

```typescript
projectsQueryKey(organizationId, query) → ['projects', organizationId, query]
```

**Get single project:**

```typescript
projectQueryKey(organizationId, projectId) → ['projects', organizationId, projectId]
```

This ensures that when switching organizations, the QueryClient treats `projects-org-1` and `projects-org-2` as completely separate cache entries.

### 2. Query Disabling Without Organization Context (Already In Place)

All project hooks disable queries when there's no active organization:

```typescript
projectsQueryOptions(organizationId, query) → {
  enabled: organizationId.length > 0,
  ...
}
```

This prevents:

- Orphaned requests when organization is not set
- Accidental fetches for wrong tenant context
- UI rendering stale data

### 3. Query Invalidation on Organization Change (New)

Updated `OrganizationSwitcher` to invalidate all organization-scoped queries when the user switches workspaces:

```typescript
void queryClient.invalidateQueries({
  predicate: (query) =>
    (query.queryKey[0] === 'organizations' ||
      query.queryKey[0] === 'projects' ||
      query.queryKey[0] === 'boards' ||
      query.queryKey[0] === 'issues' ||
      query.queryKey[0] === 'members') &&
    typeof query.queryKey[1] === 'string',
})
```

This ensures:

- Project cache for the old organization is cleared
- Project cache for the new organization is fresh
- When new project data is loaded, it's for the active organization only
- UI won't display stale project data from the previous workspace

### 4. Test Coverage

Added comprehensive tests in `OrganizationSwitcher.test.tsx` to verify:

- Organization-scoped queries are invalidated when switching organizations
- Query invalidation includes projects, boards, issues, and members
- Invalidation does NOT occur when switching to the same organization
- Predicate correctly identifies organization-scoped queries by their key structure

## Verification

The implementation satisfies the acceptance criteria:

✅ **Project data is never fetched without the active organization context**

- Queries are disabled when `organizationId` is empty
- hooks like `useListProjects` pass empty string when no org is active, disabling the query

✅ **Project data is properly scoped to organization**

- All query keys include `organizationId` as the second element
- Different organizations have completely separate cache entries

✅ **Project data is cleared when organization changes**

- Organization switcher invalidates all project queries for the old org
- New queries for the new org will fetch fresh data
- UI won't show stale data from previous workspace

## Related Files Changed

1. `src/components/layout/OrganizationSwitcher/index.tsx` — Extended invalidation predicate to include projects and other org-scoped queries
2. `src/components/layout/OrganizationSwitcher/OrganizationSwitcher.test.tsx` — Added test coverage for query invalidation behavior
3. `docs/next-tasks-and-subtasks.md` — Marked task 4.1.6 complete
