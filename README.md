# Slide Extractor

Pulls the slides out of a recorded lecture and saves them as a PDF or a set of images. It runs in the browser, with no install and no upload: the video is processed on your own machine.

I made it because my course lectures are only available as video, and I wanted the slides to revise from.

## Usage

1. Open `index.html` in Chrome, Edge or Firefox (or the GitHub Pages version).
2. Add one or more videos (MP4, WebM, MOV or `.ts`).
3. If the video also shows the teacher or black borders, drag a box around the slide in the preview.
4. Click **Extract slides**, delete any slide you don't want, then download the PDF or a ZIP of JPEGs.

## Options

| Option | Effect |
|---|---|
| Check a frame every (s) | Sampling interval. Lower catches fast slide changes but takes longer. |
| Sensitivity | Share of the picture that must change to count as a new slide. |
| Merge slides that appear step by step | Keeps only the most complete version of a slide that is revealed progressively. |

## How it works

1. The video is loaded in a hidden `<video>` element and seeked to a frame every N seconds.
2. Each frame is cropped to the selected area, shrunk to 192×108 and converted to grayscale.
3. It is compared to the last kept slide. If more than the chosen share of pixels changed by a large amount, the frame is a candidate for a new slide. The frame is then re-captured 0.8 s later so that fades have finished.
4. If merging is on, the candidate is compared to the previous slide: when nearly all the dark content (text, figures) of the previous slide is still there unchanged, the candidate is the same slide with more revealed and replaces it.
5. Kept frames are drawn at full resolution on a canvas and exported as JPEG. The PDF and ZIP files are written by hand in `js/pdf.js` and `js/zip.js`.

`.ts` (MPEG transport stream) files can't be played by browsers directly, so they are first remuxed to fragmented MP4 with [mux.js](https://github.com/videojs/mux.js) and played through Media Source Extensions. That library is the only dependency and is loaded from a CDN only when a `.ts` file is added.

## Project layout

```
index.html        page structure
css/style.css     styles
js/util.js        small shared helpers
js/input.js       file picking, .ts grouping, slide-area selector
js/ts.js          .ts to MP4 conversion, opening a video
js/extract.js     sampling and slide detection
js/pdf.js         PDF writer
js/zip.js         ZIP writer
js/ui.js          results view and downloads
```

There is no build step. Scripts are plain files loaded in order, so the page also works when opened straight from disk.

## Limitations

- `.ts` support needs H.264 video and AAC audio, is held entirely in memory, and does not handle encrypted streams. Large files should be converted to MP4 first (`ffmpeg -i in.ts -c copy out.mp4`).
- Sampling is periodic, so a slide shown for less than the interval can be missed.
- The same crop box is used for every video added at once.
- Only tested on lecture recordings with a static slide layout.

## Hosting

Settings → Pages → deploy from the `main` branch, root folder.

## License

MIT
