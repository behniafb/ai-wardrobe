# Project: AI Wardrobe
## Complete Android Application — Low-Fidelity Wireframe

### 1. Your Role

Act as a senior UX architect and product designer specializing in mobile applications.

Your task is to design the complete information architecture, navigation, screen structure, and user flows for an Android-first personal AI wardrobe application.

I want a comprehensive, connected, multi-screen wireframe of the entire application.

**IMPORTANT: This is a wireframing exercise, NOT a visual design exercise.**

Do not spend time on branding, decorative elements, colors, illustrations, sophisticated typography, or visual polish.

Focus on:
- Information architecture
- User experience
- Screen hierarchy
- Navigation
- Content organization
- User interactions
- Information density
- Feature discoverability
- Efficient workflows
- Empty, loading, and error states

Use simple grayscale wireframe elements, neutral backgrounds, basic typography, placeholder images, and standard Android UI patterns.

The result should look like a functional low-fidelity product wireframe, not a finished application.

---

# 2. Product Vision

AI Wardrobe is a personal wardrobe management and AI-powered styling assistant.

Its primary purpose is to help users:

1. Know exactly what clothes they own.
2. Quickly decide what to wear.
3. Discover outfit combinations using their existing clothes.
4. Plan outfits for upcoming days and occasions.
5. Track the availability and condition of clothing.
6. Understand their clothing preferences and improve their style over time.
7. Visualize potential outfits on their own photos.
8. Manage their entire wardrobe using AI-assisted data extraction and editing.

The application should make the daily question "What should I wear today?" extremely easy to answer.

The experience should be fast, practical, and convenient.

The user should not need to spend several minutes navigating the application just to find an outfit.

## Core Product Principles

- Speed first: Common actions should require minimal navigation and interaction.
- Local-first: The application should be designed around locally stored wardrobe data and cached images. Do not assume that every screen requires an internet connection.
- AI-assisted, not AI-dependent: Core wardrobe management should remain usable without AI services.
- User control: AI-generated information must be editable and correctable.
- Data portability: Users must be able to export and import their wardrobe information in readable JSON or YAML.
- Practical recommendations: Never recommend clothing that is currently unavailable.
- Incremental complexity: Basic wardrobe management should be simple, while advanced AI features should remain discoverable without overwhelming the main experience.

---

# 3. Target Platform

Design for:
- Android smartphones.
- Portrait orientation as the primary layout.
- Modern Android screen dimensions.
- Touch-friendly interactions.
- Standard Android navigation conventions.
- Bottom navigation for the primary application sections.

The application should feel like a native mobile product.

Do not design a desktop dashboard or a responsive website.

---

# 4. Main Navigation Architecture

Use a bottom navigation bar with five primary sections:

1. Today
2. Wardrobe
3. Planner
4. AI Stylist
5. Profile

Each section should have a clear purpose.

### Today
The primary dashboard. Helps users decide what to wear today.

### Wardrobe
Manage clothing items, categories, images, metadata, and availability.

### Planner
Plan outfits for future dates and occasions.

### AI Stylist
Discover outfit combinations, receive recommendations, and access advanced styling features.

### Profile
Preferences, personal information, data management, import/export, and application settings.

Use secondary navigation, tabs, filters, sheets, and detail pages where appropriate.

Avoid putting every feature directly into the bottom navigation.

---

# 5. Detailed Screen Requirements

## A. Onboarding and Initial Setup

Design a lightweight onboarding flow.

### Screen A1 — Welcome
- Application introduction.
- Brief explanation of its main capabilities.
- Get Started button.
- Sign-in or account options, if necessary.

### Screen A2 — Personal Style Preferences
Allow users to optionally configure:
- Preferred clothing styles.
- Favorite colors.
- Colors they dislike.
- Preferred level of formality.
- Typical occasions.
- General styling preferences.

Do not make onboarding excessively long.

### Screen A3 — Personal Information
Optional information:
- Profile photo.
- Gender presentation or preferred styling context.
- Height and other measurements, if relevant to outfit visualization.
- Location for weather-based recommendations.

Make optional information clearly optional.

### Screen A4 — Wardrobe Setup
Offer two primary choices:
- Add clothes manually.
- Import existing wardrobe data.

Explain that users can also skip this step and configure their wardrobe later.

### Screen A5 — Initial Wardrobe Empty State
Show how to begin adding clothing.

Provide a prominent Add Clothes action.

---

## B. Today — Main Dashboard

This is the most important screen in the application.

Optimize it for quick daily use.

### Screen B1 — Today Dashboard

Include:

**Header**
- Greeting.
- Current date.
- Profile shortcut.
- Weather summary.

**Today's Outfit**
- Main recommended outfit.
- Visual placeholders for the selected clothing items.
- Outfit name or short description.
- Occasion or style tags.
- Suitability information.
- Button to view outfit details.

**Quick Actions**
- Generate another outfit.
- Build an outfit manually.
- Plan an outfit.
- Browse wardrobe.

**Wardrobe Status Summary**
- Total clothing items.
- Items currently unavailable.
- Items being washed or repaired.

**Additional Recommendations**
- Alternative outfits.
- Suggestions based on weather or occasion.

The recommended outfit should be the most prominent element.

Avoid turning this screen into an analytics dashboard.

### Screen B2 — Outfit Recommendation Details

Show:
- Complete outfit composition.
- Each clothing item.
- Clothing category.
- Why the items work together.
- Weather suitability.
- Occasion suitability.
- Styling suggestions.

Actions:
- Wear this outfit.
- Save outfit.
- Add to planner.
- Replace an individual item.
- Generate another combination.
- Provide feedback.

### Screen B3 — Replace Clothing Item

When users want to replace one item in an outfit:
- Show alternative items from the same category.
- Exclude unavailable items.
- Allow filtering.
- Preview the outfit with the replacement.
- Confirm the replacement.

### Screen B4 — Outfit Feedback

After wearing an outfit, allow users to provide feedback:

- Overall rating.
- Comfort.
- Style satisfaction.
- Confidence.
- Received compliments or reactions.
- Optional notes.
- Optional voice note.

Make feedback quick and optional.

---

## C. Wardrobe Management

### Screen C1 — Wardrobe Overview

Show:
- Total items.
- Category overview.
- Search.
- Filter.
- Sort.
- Add Clothes action.

Display clothing items using a grid layout.

Categories should include:
- Tops.
- Shirts.
- T-shirts.
- Sweaters and hoodies.
- Jackets and coats.
- Trousers.
- Jeans.
- Shorts.
- Shoes.
- Accessories.
- Other.

Allow users to browse by category.

### Screen C2 — Category View

Show all items belonging to a selected category.

Include:
- Search within category.
- Filters.
- Sorting.
- Grid/list view option.
- Add item action.

### Screen C3 — Clothing Item Details

Show:
- Main clothing image.
- Additional images.
- Item name.
- Category.
- Brand.
- Main color.
- Secondary colors.
- Material.
- Pattern.
- Style.
- Season.
- Formality.
- Suitable occasions.
- Purchase date and price (optional).
- User notes.
- Current availability status.

Actions:
- Edit.
- Delete.
- Change availability.
- Add to outfit.
- View outfits containing this item.

### Screen C4 — Add Clothing Item

Support two methods:

**Method 1: Photo Upload**
- Take a photo.
- Select an image from the gallery.
- Upload multiple images.

**Method 2: Manual Entry**
- Enter item information manually.

Allow users to edit all extracted information.

### Screen C5 — Batch Photo Upload

This is an important feature.

Users should be able to add many clothing photos in one operation.

The flow should support:

1. Select multiple photos.
2. Assign a category to the batch, if desired.
3. Upload or process images.
4. AI analyzes each item.
5. Display extracted information.
6. Allow users to review and correct the information.
7. Confirm and save all items.

Design this as a practical batch-processing workflow.

Include:
- Processing progress.
- Number of successfully processed items.
- Failed items.
- Items awaiting review.
- Retry action.
- Bulk confirmation.

Do not force users to manually configure every attribute during upload.

### Screen C6 — AI Metadata Review

After AI analyzes clothing photos, users should see editable extracted attributes.

For each item:
- Image.
- Suggested category.
- Name.
- Colors.
- Material.
- Pattern.
- Style.
- Season.
- Other detected attributes.

Clearly distinguish AI-generated suggestions from confirmed information.

Users should be able to:
- Accept all suggestions.
- Edit individual fields.
- Reject incorrect attributes.
- Retry analysis.
- Save the item.

### Screen C7 — Edit Clothing Item

Provide a complete editable form for all clothing metadata.

Use appropriate controls:
- Text fields.
- Dropdowns.
- Multi-select chips.
- Color selectors.
- Image management.

Avoid making the form unnecessarily long or difficult to navigate.

---

# 6. Clothing Availability and Laundry Management

Clothing availability is essential to the recommendation engine.

An item must not appear in a recommended outfit if it is unavailable.

Use the following states:

1. Ready — Available to wear.
2. Worn — Recently worn and awaiting the next status update.
3. Dirty — Needs washing.
4. Washing — Currently being washed.
5. Drying — Washed but not ready.
6. Needs Repair — Temporarily unavailable.

### Screen D1 — Clothing Status Management

Allow users to change an item's status directly from:
- Item details.
- Wardrobe grid.
- Outfit details.

### Screen D2 — Laundry Overview

Show clothing items grouped by status.

Provide:
- Dirty items.
- Washing items.
- Drying items.
- Items needing repair.

Allow users to update statuses quickly.

### Screen D3 — Status Change Flow

When a user marks an outfit as worn:
- Allow the user to mark all outfit items as worn.
- Allow individual item status changes.
- Make the process simple and fast.

Do not require unnecessary confirmation dialogs.

---

# 7. Outfit Builder

Users must be able to create outfits manually using their own wardrobe.

### Screen E1 — Outfit Builder

Provide a structured workspace with clothing slots:

- Top.
- Bottom.
- Shoes.
- Outerwear.
- Accessories.

Allow users to:
- Select an item for each slot.
- Replace an item.
- Remove an item.
- Preview the combination.
- Save the outfit.

Only show available items by default.

### Screen E2 — Select Clothing Item

Show a selectable grid of wardrobe items.

Include:
- Category filtering.
- Search.
- Availability filtering.
- Item selection.

### Screen E3 — Save Outfit

Allow users to specify:
- Outfit name.
- Occasion.
- Style.
- Season.
- Tags.
- Notes.

### Screen E4 — Saved Outfit Details

Show the saved outfit and its composition.

Actions:
- Edit.
- Duplicate.
- Wear today.
- Add to planner.
- Delete.

---

# 8. Planner and Calendar

### Screen F1 — Planner Overview

Provide:
- Calendar view.
- Weekly view.
- Upcoming planned outfits.
- Empty days.
- Quick add action.

The weekly view should be easy to scan.

### Screen F2 — Day Details

Show:
- Selected date.
- Planned outfit.
- Occasion.
- Notes.
- Weather information, if available.

Actions:
- Add outfit.
- Change outfit.
- Remove plan.

### Screen F3 — Plan an Outfit

Allow users to:
- Select a saved outfit.
- Generate an outfit recommendation.
- Build a new outfit.
- Set an occasion.
- Add notes.

### Screen F4 — Weekly Outfit Planning

Allow users to plan outfits for multiple days.

Make it easy to:
- Assign an outfit to a date.
- Reuse saved outfits.
- Replace planned outfits.
- Identify days without an outfit.

Do not make the calendar unnecessarily complex.

---

# 9. AI Stylist

This section is the intelligent styling assistant.

It should help users discover combinations and make styling decisions.

### Screen G1 — AI Stylist Home

Provide several clear entry points:

- What should I wear?
- Create an outfit for an occasion.
- Suggest outfits based on the weather.
- Find combinations using a specific item.
- Help me style a particular clothing item.
- Generate new outfit ideas.

### Screen G2 — Outfit Generation Preferences

Allow users to specify:
- Occasion.
- Weather or temperature.
- Season.
- Desired style.
- Formality.
- Preferred colors.
- Specific items they want to wear.
- Items they want to avoid.

Keep the default flow lightweight.

Users should be able to generate recommendations without completing every field.

### Screen G3 — AI Outfit Results

Show several outfit recommendations.

For each:
- Outfit preview.
- Clothing items.
- Style description.
- Suitability.
- Short explanation.

Actions:
- View details.
- Save.
- Modify.
- Regenerate.

### Screen G4 — Conversational Stylist

Provide a conversational interface where users can ask questions such as:

- What should I wear to a party tonight?
- How can I style these trousers?
- Suggest something with my black shirt.
- I want something casual but elegant.
- Which shoes work best with this outfit?

Include:
- Text input.
- Voice input.
- Contextual clothing suggestions.
- Outfit preview cards.

The assistant should understand the user's actual wardrobe rather than suggesting items they do not own, unless the user explicitly asks for shopping recommendations.

---

# 10. Outfit Visualization and Virtual Try-On

This is an advanced feature, but include its complete user journey in the wireframe.

### Screen H1 — Try-On Introduction

Explain that users can visualize outfits on their own photos.

### Screen H2 — Select Personal Photo

Allow users to:
- Take a photo.
- Select a photo from the gallery.
- Choose an existing profile photo.

### Screen H3 — Select Outfit

Allow users to:
- Select a saved outfit.
- Select a generated outfit.
- Build an outfit before visualization.

### Screen H4 — Visualization Processing

Show a clear processing state.

### Screen H5 — Visualization Result

Display:
- User photo.
- Generated outfit visualization.
- Original and generated image comparison.

Actions:
- Try another outfit.
- Save result.
- Share result.
- Return to outfit details.

Do not assume that virtual try-on will always produce a perfect or physically accurate result.

Include appropriate loading and failure states.

---

# 11. Profile and Settings

### Screen I1 — Profile Overview

Include:
- Profile photo.
- Personal style preferences.
- Personal information.
- Application settings.
- Data management.

### Screen I2 — Style Preferences

Allow users to manage:
- Favorite colors.
- Disliked colors.
- Preferred styles.
- Formality preferences.
- Favorite outfit types.
- Typical occasions.
- Seasonal preferences.

### Screen I3 — Weather and Location Preferences

Allow users to configure:
- Location.
- Temperature units.
- Weather-based recommendations.
- Seasonal preferences.

### Screen I4 — Data Management

This is a particularly important feature.

Users must have control over their wardrobe data.

Provide:

**Export**
- Export complete wardrobe data.
- Export JSON.
- Export YAML.
- Include image references or images where appropriate.
- Export outfit information.
- Export personal preferences.

**Import**
- Import JSON.
- Import YAML.
- Preview imported data.
- Validate the file.
- Show errors and warnings.
- Confirm import.

**Important workflow:**

The user should be able to export wardrobe information as a readable file, edit it manually or with an external LLM, and import the corrected file again.

For example:

1. Export wardrobe.json.
2. Edit it using a text editor or AI assistant.
3. Import the updated file.
4. Review changes.
5. Confirm the update.

Design this as a first-class product capability, not a hidden technical setting.

### Screen I5 — Import Preview

Show:
- Number of new items.
- Number of updated items.
- Number of unchanged items.
- Validation errors.
- Conflicting records.

Allow the user to review and confirm changes before applying them.

### Screen I6 — Application Settings

Include:
- Language.
- Theme.
- Notifications.
- Privacy.
- AI preferences.
- Image storage preferences.
- Backup settings.
- About.

---

# 12. Global Search and Filtering

Provide a consistent search experience.

Users should be able to search for:
- Clothing items.
- Categories.
- Colors.
- Brands.
- Styles.
- Saved outfits.

Provide useful filters:
- Category.
- Color.
- Season.
- Occasion.
- Style.
- Availability.

Search and filtering should be accessible from relevant sections without unnecessary navigation.

---

# 13. Important UX States

Do not design only ideal, populated screens.

Include wireframes for the following states where relevant:

### Empty States
- No wardrobe items.
- No saved outfits.
- No planned outfits.
- No feedback history.
- No imported data.

### Loading States
- AI outfit generation.
- Image processing.
- Batch upload.
- Virtual try-on.
- Data import.

### Error States
- Image upload failure.
- AI processing failure.
- Invalid JSON/YAML file.
- Import validation failure.
- Network unavailable.

### Success States
- Clothing item saved.
- Batch import completed.
- Outfit saved.
- Outfit added to planner.
- Data exported successfully.

The application should remain usable when internet access is unavailable.

For AI-dependent features, explain that the feature requires connectivity rather than making the whole application unusable.

---

# 14. Core User Journeys

The screens must be connected into realistic user flows.

Prioritize these journeys:

### Journey 1 — First-Time User

Welcome → Preferences → Add Clothes → Batch Upload → AI Metadata Review → Wardrobe Overview → Today Dashboard.

### Journey 2 — Daily Outfit Decision

Open App → Today Dashboard → Review Recommendation → View Outfit → Replace Item if Necessary → Confirm Outfit → Mark as Worn.

This should be one of the shortest and most efficient flows.

### Journey 3 — Add Multiple Clothes

Wardrobe → Add Clothes → Select Multiple Photos → AI Processing → Review Extracted Metadata → Confirm → Wardrobe Updated.

### Journey 4 — Manually Create an Outfit

Outfit Builder → Select Top → Select Bottom → Select Shoes → Preview → Save.

### Journey 5 — Plan an Upcoming Occasion

Planner → Select Date → Choose Occasion → Generate Outfit → Review Alternatives → Save Plan.

### Journey 6 — Ask AI Stylist

AI Stylist → Enter Request → Select Preferences (optional) → Generate Recommendations → Review → Save Outfit.

### Journey 7 — Update Laundry Status

Wardrobe → Select Item → Change Status → Item Becomes Unavailable → Recommendation Engine Excludes It.

### Journey 8 — Export and Correct Wardrobe Data

Profile → Data Management → Export JSON/YAML → External Editing → Import → Preview Changes → Confirm.

### Journey 9 — Virtual Try-On

AI Stylist or Outfit Details → Select Personal Photo → Select Outfit → Generate Visualization → Review Result.

---

# 15. Product Logic and Design Constraints

These rules should influence the wireframes.

1. Unavailable clothing must not be included in outfit recommendations by default.
2. Users must be able to override certain recommendation filters when explicitly browsing their entire wardrobe.
3. Clothing metadata must always be editable.
4. AI-generated information must be distinguishable from user-confirmed information.
5. Batch operations should support reviewing multiple items efficiently.
6. An outfit should consist of references to existing wardrobe items rather than duplicate clothing records.
7. A clothing item can belong to multiple saved outfits.
8. Users should be able to save outfits independently of the planner.
9. The daily recommendation should be accessible immediately after opening the application.
10. Core wardrobe operations should not require AI or cloud connectivity.
11. Exported data should be human-readable and portable.
12. Do not introduce unnecessary features that are not described in this brief.

---

# 16. Wireframe Deliverables

Create a complete, organized wireframe project.

### Deliverable 1 — Information Architecture

Start with a clear overview of:
- Primary navigation.
- Secondary navigation.
- Screen hierarchy.
- Relationships between features.

### Deliverable 2 — Complete Screen Set

Create all the screens described in this brief.

Organize them into logical sections:
- Onboarding.
- Today.
- Wardrobe.
- Laundry.
- Outfit Builder.
- Planner.
- AI Stylist.
- Virtual Try-On.
- Profile and Settings.

### Deliverable 3 — Connected User Flows

Connect screens using realistic navigation and interactions.

Use clickable elements where possible.

Examples:
- Tapping a clothing item opens its details.
- Tapping Add Clothes opens the upload flow.
- Tapping a recommended outfit opens its details.
- Tapping a calendar day opens that day's plan.
- Tapping Export opens the data export flow.

### Deliverable 4 — Reusable Components

Identify common components:
- Bottom navigation.
- Top app bar.
- Clothing item card.
- Outfit card.
- Category selector.
- Filter controls.
- Status badge.
- Empty state.
- Loading indicator.
- Confirmation dialog.
- Bottom sheet.

Reuse components consistently.

### Deliverable 5 — Screen Organization

Keep the project organized.

Use descriptive names for frames and sections.

Ensure that the wireframes can be reviewed as a complete product rather than a collection of unrelated screens.

---

# 17. Design Instructions — Extremely Important

For this stage:

- Use low-fidelity wireframes.
- Use grayscale.
- Use simple rectangles and placeholders for images.
- Use basic typography.
- Use minimal decoration.
- Avoid branding decisions.
- Avoid elaborate illustrations.
- Avoid polished gradients, shadows, and effects.
- Do not spend time selecting a visual identity.
- Prioritize usability and information architecture.

I want to evaluate the product structure before deciding how the application should look.

Do not simplify the application into only five dashboard screens.

I want the complete screen inventory and the important workflows, including secondary screens, editing flows, dialogs, and empty states.

If the tool cannot generate every screen in one operation, prioritize the main navigation and core user journeys first, then continue with the remaining sections while maintaining consistent navigation and component structure.

**Final objective: Deliver a comprehensive, connected, low-fidelity wireframe of the entire AI Wardrobe Android application, ready for UX review and later visual design.**