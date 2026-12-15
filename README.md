# Cararenato

Responsive dark-themed game discovery frontend prototype.

## Included
- Responsive landing page and game discovery cards
- Category filters and search
- Local preview sign-up and sign-in interaction
- Creator Studio navigation placeholder

## Important
This is a static frontend preview. Preview credentials are stored in this browser only and are not secure production accounts. Do not use a real password. There is no real authentication backend, multiplayer runtime, publishing service, moderation system, or Creator Studio editor yet.

## Cloudflare Pages deployment
1. Open Workers & Pages in the Cloudflare dashboard.
2. Create application, choose Pages, then Connect to Git.
3. Select this repository and the main branch.
4. Choose None as framework preset.
5. Leave build command empty.
6. Set build output directory to /.
7. Deploy.

No build command or paid API is required for this static preview.

## Next
Implement Cloudflare Worker API, D1 database, secure account sessions, game publishing, and the browser-based 3D Creator Studio.

## Creator Studio (Beta)

Open `studio.html` after deploying the repository. The browser-based editor uses Three.js from jsDelivr and includes:
- 3D scene with orbit camera, grid, lighting and shadows
- Add block, sphere, cylinder and cone parts
- Select objects, rename, recolor, resize, reposition and delete
- Save a draft in the current browser and export/import the project JSON file
- Prepare a project metadata export

### Current limitations

This is an early browser editor prototype, not a Roblox-equivalent engine. Projects are stored locally unless exported. There is no cloud account system, public game hosting, multiplayer runtime, moderation service, or server-side publishing yet. The homepage demo login is not secure and must not be used with a real password.
