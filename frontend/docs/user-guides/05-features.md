# Features

This guide provides detailed documentation for all features available in the frontend gallery application.

## Search

The search feature allows you to find albums and images by searching their titles and descriptions.

### Accessing Search

The search bar is located in the header at the top of every page. It's always visible and accessible.

### How to Search

1. Click in the search bar or use keyboard focus
2. Type your search query
3. Results appear automatically as you type (debounced)
4. Press Enter to navigate to search results
5. Click the X button to clear the search

### What Gets Searched

Search looks through:
- Album titles
- Album descriptions
- Image titles
- Image descriptions

### Search Results

- **Results Page**: Navigate to `/search?q=your-query`
- **Highlighted Matches**: Matching text is highlighted in results
- **Click to Navigate**: Click any result to go to that album or image
- **Clear Search**: Clear the search bar to return to browsing

### Context-based result ordering

When you search from an album page (or open a search URL that includes an album), results are ordered by relevance to that album:

- **Tier 1**: Direct children of the album appear first.
- **Tier 2**: Other descendants (nested subalbums) of that album appear next.
- **Tier 3**: The rest of the site follows.

Within each tier, the usual relevance and title order is preserved. Context is passed via the optional URL parameter `?album=id` (e.g. `/search?q=term&album=123`). If you search from the home page or use a URL without `album`, results use the default single-tier order (relevance and title only). The album param is added automatically when you submit search from an album or album image page, and the URL remains shareable and bookmark-friendly.

### Search Tips

- Search is case-insensitive
- Partial matches are supported
- Multiple words are searched independently
- Empty search clears results and returns to home

## Filters

The filter panel allows you to filter albums and images by various criteria.

### Accessing Filters

The filter panel appears on the home page and album detail pages. It can be collapsed/expanded using the toggle button.

### Filter Types

#### Type Filter

Filter by item type:
- **All**: Show both albums and images
- **Albums Only**: Show only albums
- **Images Only**: Show only images

#### Date Range Filter

Filter items by creation date:
- **Start Date**: Earliest date to include
- **End Date**: Latest date to include
- **Clear Dates**: Remove date filter

### Using Filters

1. Open the filter panel
2. Select filter options
3. Results update automatically
4. Use filter badges to see active filters
5. Click "Clear All Filters" to remove all filters

### Filter Badges

Active filters are shown as badges:
- Each badge shows the filter type and value
- Click a badge to remove that specific filter
- Badges update as you change filters

### Filter Combinations

Multiple filters can be active simultaneously:
- Type filter + Date range filter
- All filters work together (AND logic)
- Clear individual filters or all at once

## Sorting

The sort dropdown allows you to organize albums and images in different ways.

### Accessing Sort

The sort dropdown appears on album detail pages. It's typically located near the view mode toggle.

### Sort Options

Available sort options:

- **Date (Newest First)**: Most recent items first
- **Date (Oldest First)**: Oldest items first
- **Name (A-Z)**: Alphabetical order
- **Name (Z-A)**: Reverse alphabetical order
- **Size (Smallest First)**: Smallest images first (by dimensions)
- **Size (Largest First)**: Largest images first (by dimensions)

### Using Sort

1. Open the sort dropdown
2. Select a sort option
3. Items reorganize immediately
4. Sort persists as you navigate

### Sort Interactions

- **With Filters**: Sort applies to filtered results
- **With Search**: Sort applies to search results
- **View Modes**: Sort works in both grid and list views

## View Modes

View modes control how albums and images are displayed.

### Available View Modes

#### Grid View

- Items displayed in a responsive grid
- Thumbnails shown for images
- Album cards with preview images
- Optimized for visual browsing

#### List View

- Items displayed in a vertical list
- More information visible per item
- Compact layout
- Optimized for text-based browsing

### Switching View Modes

1. Find the view mode toggle (grid/list icons)
2. Click the desired view mode
3. Layout updates immediately
4. Preference is saved per content type

### View Mode Preferences

- **Separate Preferences**: Albums and images have separate view mode preferences
- **Persistent**: Your preference is saved and remembered
- **Per Content Type**: Grid for albums, list for images (or vice versa)

## Lightbox (Image Viewing)

The lightbox provides full-screen image viewing with advanced features.

### Opening the Lightbox

Click on any image thumbnail to open it in the lightbox.

### Lightbox Features

#### Image Display

- **Full-Screen**: Image displayed in modal overlay
- **Progressive Loading**: Thumbnail loads first, then full image
- **Loading States**: Visual feedback during image loading
- **Error Handling**: Graceful error display if image fails to load

#### Navigation

- **Previous/Next Buttons**: Click to navigate between images
- **Keyboard Arrows**: Use Left/Right arrow keys
- **Image Counter**: Shows current position (e.g., "3 of 15")
- **Disabled States**: Buttons disabled at first/last image

#### Zoom and Pan

- **Zoom In/Out Buttons**: Click to zoom
- **Mouse Wheel**: Ctrl/Cmd + scroll to zoom
- **Touch Pinch**: Pinch to zoom on mobile
- **Pan**: Drag to pan when zoomed
- **Reset Zoom**: Button to return to fit-to-screen
- **Zoom Limits**: 100% to 400% zoom range

#### Image Information

- **Title**: Image title displayed
- **Description**: Image description (if available)
- **Dimensions**: Image width × height
- **Date**: Formatted creation date

#### Closing the Lightbox

- **Close Button**: Click X button
- **Backdrop Click**: Click outside the image
- **Escape Key**: Press Escape
- **Touch Swipe**: Swipe up/down on mobile (when not zoomed)

### Keyboard Shortcuts

- **Arrow Left**: Previous image
- **Arrow Right**: Next image
- **Escape**: Close lightbox
- **Mouse Wheel**: Previous/next image (up/down)
- **Ctrl/Cmd + Mouse Wheel**: Zoom in/out
- **Tab**: Navigate between controls

### Touch Gestures (Mobile)

- **Swipe Left/Right**: Navigate between images (when not zoomed)
- **Swipe Up/Down**: Close lightbox (when not zoomed)
- **Pinch**: Zoom in/out
- **Drag**: Pan when zoomed

### Lightbox Behavior

- **Focus Management**: Focus trapped within lightbox
- **Body Scroll Lock**: Prevents background scrolling
- **Accessibility**: Full ARIA support for screen readers
- **Responsive**: Adapts to screen size

## Breadcrumb Navigation

Breadcrumbs show your current location in the album hierarchy.

### Understanding Breadcrumbs

Breadcrumbs display the path from the root album to the current album:
- **Home** → **Vacation** → **2024** → **Beach Photos**

### Using Breadcrumbs

- **Click to Navigate**: Click any breadcrumb to go to that album
- **Current Location**: Last item shows current page (not clickable)
- **Home Link**: First item links to home page

### Breadcrumb Display

- **Hidden on Home**: Breadcrumbs hidden on home page (only one level)
- **Visible on Albums**: Shown on all album detail pages
- **Semantic HTML**: Proper navigation structure for accessibility

## Themes

The theme system allows you to customize the appearance of the gallery.

### Available Themes

- **Classic** (default): Gallery 2's Matrix theme as lanbilder.se ran it in 2006, with the root album as the 2013 list of all albums (one row per album with its sub-albums, no paging)
- **Light** and **Dark**: the modern themes

### Switching Themes

- In the classic theme: the "Theme:" dropdown at the bottom of the left sidebar (Classic preselected) switches to "Modern: Dark" or "Modern: Light".
- In the modern themes: the theme dropdown in the header, next to the search bar, lists all three.
- The change applies immediately and is saved in browser storage (`gallery-theme`); it applies to every page.

### Theme Icons

- **Sun Icon**: Light
- **Moon Icon**: Dark
- **Gallery Icon**: Classic

### Per-Album Theme Configuration

You can assign a specific theme to individual albums via `public/album-themes.json`. See [docs/theming/per-album-configuration.md](../../../docs/theming/per-album-configuration.md) for full documentation. When viewing an album with a theme override, that theme is applied instead of your stored preference.

**File location**: `frontend/public/album-themes.json`

**Structure**:
- `defaultTheme` (optional): Theme used when an album has no override. Defaults to `"original"`.
- `albumThemes` (optional): Map of album ID (as string) to theme name. Example: `"7": "dark"` applies dark theme to album 7.

**Example** (see [album-themes.json.example](../../public/album-themes.json.example)):

```json
{
  "defaultTheme": "original",
  "albumThemes": {
    "7": "dark",
    "12": "light"
  }
}
```

**Behavior**:
- Albums without an entry use `defaultTheme` (or app default if omitted)
- Invalid theme names fall back to `defaultTheme`
- On home page and search, your stored theme preference is used (no album override)
- File is loaded at runtime; no rebuild required

## Virtual Scrolling

For large albums with many items, virtual scrolling improves performance.

### What Is Virtual Scrolling?

Virtual scrolling only renders visible items, improving performance for large lists.

### When It Activates

Virtual scrolling automatically activates for:
- Large albums (hundreds or thousands of items)
- Both grid and list views
- Smooth scrolling experience

### Benefits

- **Faster Loading**: Only visible items rendered
- **Smooth Scrolling**: No lag with large datasets
- **Lower Memory**: Reduced memory usage
- **Better Performance**: Improved frame rates

### User Experience

- **Transparent**: Works automatically, no user action needed
- **Smooth**: Seamless scrolling experience
- **Responsive**: Adapts to scroll speed

## Responsive Design

The application adapts to different screen sizes and devices.

### Desktop Layout

- **Wide Grid**: Multiple columns for albums/images
- **Full Features**: All features available
- **Mouse Navigation**: Optimized for mouse interaction
- **Keyboard Support**: Full keyboard navigation

### Tablet Layout

- **Adaptive Grid**: Fewer columns, larger items
- **Touch Optimized**: Larger touch targets
- **All Features**: Full feature set available
- **Orientation Support**: Works in portrait and landscape

### Mobile Layout

- **Single Column**: Stacked layout
- **Touch Gestures**: Swipe navigation
- **Collapsible Panels**: Filters and panels can collapse
- **Optimized Controls**: Larger buttons and touch targets

### Responsive Features

- **Flexible Grid**: Adapts to screen width
- **Responsive Images**: Images scale appropriately
- **Touch Gestures**: Mobile-optimized interactions
- **Viewport Adaptation**: Works on all screen sizes

## Accessibility

The application includes comprehensive accessibility features.

### Keyboard Navigation

- **Tab Navigation**: Navigate all interactive elements
- **Enter/Space**: Activate buttons and links
- **Arrow Keys**: Navigate lightbox images
- **Escape**: Close modals and clear inputs

### Screen Reader Support

- **ARIA Labels**: Descriptive labels for all controls
- **Semantic HTML**: Proper HTML structure
- **Focus Indicators**: Clear focus indicators
- **Alt Text**: Images have descriptive alt text

### Visual Accessibility

- **High Contrast**: Themes support high contrast
- **Focus Indicators**: Clear focus states
- **Color Independence**: Information not conveyed by color alone
- **Text Alternatives**: Text alternatives for icons

## Performance Features

Several features improve application performance.

### Lazy Loading

- **Images**: Images load as they come into view
- **Components**: Components load on demand
- **Routes**: Pages load when navigated to

### Progressive Image Loading

- **Thumbnail First**: Thumbnail loads quickly
- **Full Image**: Full image loads progressively
- **Blur Effect**: Smooth transition from thumbnail to full image

### Image Caching

- **Browser Cache**: Images cached by browser
- **Memory Cache**: Frequently viewed images cached in memory
- **Reduced Requests**: Cached images don't re-download

### Code Splitting

- **Route-Based**: Each route loads separately
- **Vendor Chunks**: Libraries in separate bundles
- **Faster Initial Load**: Only necessary code loads first

## Next Steps

- **Build and Deploy**: See [06-building-deployment.md](06-building-deployment.md)
- **Troubleshooting**: See [07-troubleshooting.md](07-troubleshooting.md) if you encounter issues

## Adding albums and photos (the admin site)

The gallery is edited on its own hostname (not linked from the gallery), behind Cloudflare Access
(GitHub or Google login) and a one-time code from an authenticator app. Accounts are invite-only:
the administrator adds your e-mail first.

1. Open the admin hostname, log in with GitHub or Google, enrol your authenticator app the first
   time (scan the QR code), enter the code.
2. You see the albums delegated to you (administrators see the whole gallery). Open one and press
   **New album**: title, description, summary, event date. The album starts **hidden**.
3. Drop photos on the album (JPEG, PNG, GIF, WebP or HEIC; up to 50 MB each). Each file is checked,
   GPS positions are removed, HEIC becomes JPEG. The photo's date comes from the camera's EXIF.
4. Edit titles, reorder with the arrows, pick the album's highlight, delete what should not be
   there (deletions are reversible by the administrator).
5. Untick **hidden** when the album is ready. The public site shows it within about a minute
   ("Publishing…" turns into "Published").

Your profile holds the nickname shown as "Owner:" on the public pages, an optional full name you
can choose to show instead, and a picture that only the admin site shows.
