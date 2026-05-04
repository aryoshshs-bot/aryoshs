# Firebase Security Specification

## Data Invariants
- A PDF Package must have a title, url, and uploadDate.
- `authorId` must always match the authenticated user's UID (for admin operations).
- Documents are publicly readable for clients.
- Only authenticated admins can create, update, or delete packages.

## The "Dirty Dozen" Payloads (Red Team Tests)
1. **Identity Spoofing**: Attempt to create a package with `authorId: "someone_else"`.
2. **Path Poisoning**: Attempt to create a document with ID `../../secrets`.
3. **Ghost Field Injection**: Attempt to create a package with an extra `isVerified: true` field.
4. **Size Exhaustion**: Attempt to upload a 2MB string as the `title`.
5. **PII Breach**: (N/A for this app, but we restrict read to public fields if any private ones existed).
6. **State Shortcutting**: (N/A, no complex status transitions).
7. **Orphaned Write**: (N/A, no relational tables currently).
8. **Unauthorized Update**: A non-admin user trying to update a package.
9. **Mutation Gaps**: Trying to update `id` or `authorId` (immutable fields).
10. **Type Mismatch**: Sending `uploadDate` as a string instead of a number.
11. **Negative Size**: Sending `size: -100`.
12. **Null Values**: Sending `title: null`.

## Test Runner
Generated in `firestore.rules.test.ts`.
