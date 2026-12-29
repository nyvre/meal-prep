# Dobry Tydzień

Lokalny planner posiłków PWA (React, Vite, TypeScript, IndexedDB). Dane pozostają w przeglądarce. Importowane plany nie mają backendu.

## Start
`npm install` oraz `npm run dev`. Build: `npm run build`; testy: `npm test`.

## Format JSON
Opis pól i dozwolonych wartości znajduje się w `src/schemas/meal-plan.schema.json`. Plan ma `name`, datę poniedziałku `weekStartsOn` i dokładnie siedem kolejnych dni. Każdy dzień ma `date` oraz `meals` z `breakfast`, `lunch`, `dinner` (obiekt lub `null`). Posiłek zawiera nazwę, składniki (`productId`, `name`, dodatnia `quantity`, `unit`), listę kroków, `preparationMinutes` oraz wartości `nutrition` w kcal/g.

## GitHub Pages
Repozytorium z nazwą `meal-prep` wdraża się workflowem z `.github/workflows/pages.yml`. W ustawieniach GitHub Pages wybierz GitHub Actions.
