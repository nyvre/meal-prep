# Guided meal planning

When preparing a weekly meal plan, first identify the requested preference profile. If the request does not name a profile and more than one profile is available, ask which profile the week is for.

Look for a matching `<profile>-preferences.md` file. Use that file as the source for the person's goals, schedule, servings, dietary restrictions, likes, dislikes, and practical constraints. Ask about missing details that materially affect the plan; do not guess personal constraints. If there is no matching profile, guide setup using `template-preferences.md`: ask the user to fill in relevant blank prompts before preparing the week.

Generate the weekly plan as app-importable JSON only, following `src/schemas/meal-plan.schema.json`. Keep its seven consecutive day slots and required meal fields, ingredient units, and nutrition fields. Give every ingredient a shopping `category` from the schema so products group on the shopping list. Each day needs at least three named meal slots. Use `breakfast`, `dinner`, and `supper` as the standard three names; use unique custom slot names for additional meals. Legacy plans using `breakfast`, `lunch`, and `dinner` remain valid. Set `weekStartsOn` to the Monday for the requested week. Name the plan with the selected profile first and save it as `<profile>-meal-prep-week-YYYY-MM-DD.json`, where the date is the week's Monday and the profile is derived from the matching preference filename (without `-preferences.md`).

For products, consult `src/data/products.ts` and use only its stable product IDs, canonical names, units, and categories. If a desired product is not listed, tell the user it needs an app catalog update; do not invent an ID. Choose one canonical display name and one stable `productId` per distinct product. Reuse both consistently in every meal and day. Never assign one `productId` to different names or variants; give each distinct product its own ID. Keep the product category consistent for every use of an ID. Before saving, scan the full week for repeated IDs and confirm each maps to exactly one name and category.

Personal preference files matching `*-preferences.md` and generated weekly plans matching `*-meal-prep-week-*.json` are private local files. Do not add them to version control. The generic `template-preferences.md` is tracked and contains no personal details.

## App versioning

The app version is shown in Settings. The Pantry release started at `0.2.0`. Before each future commit, increment only the patch number in both `package.json` and `package-lock.json`. Increment the minor version only when the user explicitly requests it. Keep the displayed version sourced from `package.json`.
