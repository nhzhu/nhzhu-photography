<img src="mark.svg" alt="NHZHU Photography mark" width="96">

# NHZHU Photography

A static photography portfolio centered on the images, organized into series with location and capture details.

[Visit the site](https://zhn-nibs.github.io/nhzhu-photography/)

## Features

Browse the gallery with previous and next controls, thumbnails, and autoplay. Click a photograph to see its full composition. The index can be filtered by series, and the information panel shows capture settings. The layout adapts to different screen sizes.

## Local preview

The site uses HTML, CSS, and vanilla JavaScript; no dependencies or build step are required. Download the repository and open `index.html` in a browser. Refresh the page after making changes.

## File structure

`index.html` contains the page structure; `style.css` controls the appearance; `gallery.js` handles gallery interactions; `photos.js` holds series and photograph data; `images/` contains the full-size images and thumbnails; `mark.svg` is the site mark.

## Adding photographs

Prepare two JPEGs of the same image: a web-sized full image and a smaller thumbnail. Compress them to avoid slow loading, and keep a separate backup of the original.

Place both files in `images/` with the same base name, for example `photo-031.jpg` for the full image and `photo-031-sm.jpg` for the thumbnail. The extension must be lowercase `.jpg`; do not overwrite existing files.

In `photos.js`, add an item to the desired series' `photos` array. Set `file` to the base name only, without the path, `-sm`, or extension. Replace the sample details with the photograph's own information:

```js
{ "file": "photo-031", "title": "Photo title", "alt": "A brief description of the scene", "width": 3000, "height": 2000, "settings": ["50 mm", "f/4", "1/125 s", "ISO 100"], "focus": "50% 50%" },
```

Set `width` and `height` to the actual full image dimensions. `settings` contains focal length, aperture, shutter speed, and ISO for the information panel; `alt` describes the image. The optional `focus` controls the crop's focal point and defaults to the center. Use commas between array entries, but not after the last entry.

Save and refresh the local preview. Check the thumbnail, full image, title, details, and focal point. The gallery follows the order of series and photographs in `photos.js`; move entries to change that order.

### Adding a series

Add an object to `window.albums` in `photos.js`, following the existing series. Use a unique `id`; `name` is the series name, `place` and `date` describe the location and date, and `title` is the series title. Put the image entries in its `photos` array. The index filters and chapter labels are generated from the series data.

```js
{ id: "new-series", name: "New series", place: "Location", title: "Series title", date: "2026.12", photos: [
      { "file": "photo-031", "title": "Photo title", "alt": "A brief description of the scene", "width": 3000, "height": 2000, "settings": ["50 mm", "f/4", "1/125 s", "ISO 100"] }
] },
```

The example shows the structure only. Use your own filenames and details, and prepare at least one photograph for the new series.

## Publishing updates

Commit both image files and the edited `photos.js` to `main`. GitHub Pages publishes from the root of `main`; check the Actions deployment for success before refreshing the site. If uploading through GitHub, upload the images inside `images/` and update `photos.js` at the repository root.

## Use and license

This repository does not currently include a license file. Contact the author before using or redistributing the code or photographs. Public access does not by itself grant permission to use them.

