# Yggdrasil Creations

[Visit the studio](https://yggdrasil-creations.github.io/)

This GitHub Pages website uses static HTML, CSS and JavaScript. No build is required.

## Add a game

1. Save the public screenshots as WebP files in `media/` using a distinct filename for each image. The current gallery uses a 20:9 aspect ratio.
2. In `index.html`, copy the complete `<article class="game">` element inside the Games section. Replace its title, description, release status, cover, thumbnails, alternative text, labels, store link and trailer link. Delete any unavailable links. Each gallery works independently.
3. Update the Upcoming section when you have a public announcement ready. Change the main trailer button if the featured game changes.
4. Follow the publishing steps below. Only include material intended for public release.

## Publish an update

1. Pick a new version in the format YYYYMMDD-N, increasing N for multiple updates on the same day.
2. Replace the version in `release.txt` and every matching occurrence in `index.html` including the stylesheet and script links. Use new filenames for replaced images.
3. Preview locally with `python3 -m http.server 8000` and open [the local site](http://localhost:8000/). Check the mobile menu, screenshot gallery and outgoing links.
4. Commit the changes to the main branch together. Keep `app-ads.txt`, the Google verification file and the verification meta tag intact. After GitHub Pages finishes deploying, check the site from the Play listing.

The intro runs once per browser tab session and can be replayed manually. Visitors with reduced motion enabled can start it on demand. The site checks the lightweight release marker on entry and when returning to the tab. An already cached page from before this feature was added needs a refresh once.
