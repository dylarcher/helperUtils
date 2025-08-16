# Copilot Prompt Instructions

- Before finishing chagnes within a `*.{cjs,ejs,js,jsx,mjs,ts,tsx}` file, add any missing **JSDocs** to the files methods.
- Add a `/** @type {InsertTypeHere} */` for variables causing errors or warnings due to type annotations being unset.
- Update relevant documentation anytime a change occurs.
- When a better approach to something or new feature idea comes to mind, add the suggestion to the [Feature Ideas Docs](.github/feature-ideas.md) file.
- Avoid _inline_/_block-level_ comments that are not apart of the **JSDocs** comments, instead rename variables and methods if they are ambiguous or if the context needs additional terms in the namespaces to make sense.
- If the code being changed has tests applied to it, always update the tests to reflect the adjustments and ensure new tests are added if necessary to encompass additional logic applied to the implemented code.
- Use modern vanilla javascript with **JSDocs** instead of typescript, there is a build step that generates dts files.
- Prefer `WeakMap`/`WeakSet` to `Map`/`Set` and `Map`/`Set` to `Object`/`Array`.
- Prefer `WeakMap`/`Map`/`Object` conditionals (e.g. `{ [truthy]: 12, [falsy]: 24 }[condition]`)to `if...else` statements or `switch()` cases; however, use your best judgement and apply the optimal approach for the implementation. Also, prefer _ternary_ operators to one-off `if`-statements.
- Always prefer `npm test` to using `npx ...` or calling the library directly, this is due to there being additionalconfigurations applied to the "test" script.
