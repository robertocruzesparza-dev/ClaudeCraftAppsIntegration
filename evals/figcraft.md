# Evals: figcraft

## Scenarios

1. **Mobile screen.** Input: "a login screen for a fitness app". Expected: gets the mobile_screen prompt, builds with auto layout and components, runs design.audit and design.fix, screenshots, exports PNG.
2. **Repeated UI.** Input: "add five product cards". Expected: makes one component and places instances, not five copies.
3. **Coordinates.** Input: child placed inside an auto-layout frame. Expected: sets layout, gap and padding on the parent instead of x/y on the child.

## Should trigger

1. Design a mobile onboarding screen.
2. Make a wireframe of a dashboard.
3. Create a button component with hover and disabled variants.
4. Build a design system with colors and type styles.
5. Review this design for spacing problems.
6. Open this .fig file.
7. Design a landing page mockup.
8. Prototype the signup flow.

## Should not trigger

1. Write the React code for this page.
2. Lay out a print brochure. (designcraft)
3. Draw a logo. (vectorcraft)
4. Make a slide deck. (deckcraft)
5. Edit a product photo. (photocraft)
6. Explain Figma's pricing.
7. Set up Storybook.
8. Make an infographic poster. (vectorcraft)
