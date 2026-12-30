# Meal Prep

A local-first weekly meal planner built with React, Vite, and TypeScript. Meal plans and shopping progress are stored in your browser with IndexedDB; imported plans are not sent to a server.

## Getting started

Run `npm install` and then `npm run dev` to start the development server. Use `npm test` to run the test suite and `npm run build` to create a production build.

## Meal plan files

Import a JSON file in the app. The accepted fields and values are documented in [`src/schemas/meal-plan.schema.json`](src/schemas/meal-plan.schema.json). A plan includes a name, the Monday date for its week, and seven consecutive days. Each day has a date and at least three named meal slots, each of which can contain a meal or `null`. The standard new-plan slots are `breakfast`, `dinner`, and `supper`; legacy `breakfast`, `lunch`, and `dinner` plans remain supported. Add more meals using custom slot names such as `morning snack` or `evening snack`. Meals include ingredients, instructions, preparation time, and nutrition values. Each ingredient can include a `category` (`Meat & dairy`, `Fruit & vegetables`, `Grains & bakery`, `Pantry`, `Frozen`, or `Other`) so the shopping list groups products. Include a category for every ingredient in new plans; older plans without one appear under `Other`. Reuse one canonical product name and `productId` for the same product across the week. Use distinct IDs for products with different names or variants, and keep each ID's category consistent.

Personal preference files named `*-preferences.md` are ignored by normal Git operations so they can stay local to your machine. Git can still force-add an ignored file with `git add -f`; do not force-add personal preferences to this repository.

## GitHub Pages

The repository deploys through the workflow in `.github/workflows/pages.yml`. Select **GitHub Actions** as the source in the GitHub Pages settings.

## Pantry

Pantry is shared with the Shopping list and uses the app-maintained product catalog in `src/data/products.ts`. Catalog products have stable IDs, categories, and fixed units. New meal-plan imports with unknown product IDs remain importable with a warning, but those products cannot be tracked in Pantry until the catalog is updated. Planned ingredient quantities are deducted once after each local calendar day passes. Shopping needs include only today and future dates.
