# Kiki Community

Use TypeScript, React, React Router and Tailwind CSS.

- Register routes in `src/router.ts`. Keep `src/main.tsx` focused on startup.
- Put every route page in `src/pages/`. Pages compose UI and connect it to controller logic.
- Put reusable UI in `src/components/`. Pass data and event handlers through typed props.
- Put page and component controllers, hooks, validation, data access and shared helpers in `src/lib/`. For example, pair `pages/ProfilePage.tsx` with `lib/useProfilePage.ts` when it needs state or side effects. Static views need no controller.

Before adding UI or logic, search the existing components and helpers. Extend an existing component when its purpose fits. Extract repeated markup into a shared component and repeated behavior into a hook or function. Update all affected callers so there is one implementation to maintain.

Use Tailwind utilities for styling. Keep global styles in `src/index.css`.

Run `npm run lint` and `npm run build` before handing off changes.
