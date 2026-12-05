# 0013 – Postcard photos in Cloudflare R2

- **Status:** accepted
- **Date:** 2026-12-04

## Context

Postcards (Phase 4) carry photos. Photos are the largest data in the app and are viewed far more often than they are uploaded, especially on public postcards shared from Instagram. They are also personal: a photo can reveal where someone lives.

## Decision

1. **Storage.**
   - Photos are stored in **Cloudflare R2** instead of Supabase Storage.
   - R2 does not charge for downloads (egress), so popular public postcards do not raise costs.
   - Its S3-compatible API keeps the photos portable to another provider.
2. **Behind a repository.** Photo access goes through a `PhotosRepository` in `packages/data`, so the UI does not depend on R2.
3. **Processing on the device before upload:**
   - The long edge is resized to 1600 px at about 80% quality (3–5 MB down to about 300 KB), plus a preview of about 400 px for lists.
   - Location, date and device metadata (EXIF) are removed. A public postcard must not leak a location.
   - The original stays on the user's phone; only the resized copy is uploaded.
   - HEIC photos from iPhones must be tested on browsers that cannot decode them.
4. **Signed URLs only.**
   - The server (`POST /api/photos/upload-url`) checks the user, file type and size, then issues a short-lived upload URL.
   - Photos are private by default. R2 has no Row Level Security, so the server checks whether the viewer may see the postcard before it issues a short-lived read URL (`GET /api/photos/[id]`).
5. **Quotas through entitlements** (ADR 0014). Free users get a reasonable number of photos per postcard and in total; unlimited and high-resolution photos are a paid entitlement. The upload URL endpoint checks the quota on the server.

## Consequences

- R2 credentials live only in server environment variables.
- Photo permissions are checked in code, not in the database, so they need their own tests.
- Deleting a postcard must also delete its R2 objects (a cleanup job or a delete in the same request).
