const commonsCredits = [
  { file: "Rabbit_portrait_(8189337243).jpg", title: "Rabbit portrait", author: "Berit", source: "https://commons.wikimedia.org/wiki/File:Rabbit_portrait_(8189337243).jpg", license: "CC BY 2.0", licenseUrl: "https://creativecommons.org/licenses/by/2.0/" },
  { file: "Black-ticked-tabby-oriental-shorthair-kitten.jpg", title: "Black-ticked tabby Oriental Shorthair kitten", author: "Felinlove", source: "https://commons.wikimedia.org/wiki/File:Black-ticked-tabby-oriental-shorthair-kitten.jpg", license: "CC BY 4.0", licenseUrl: "https://creativecommons.org/licenses/by/4.0/" },
  { file: "Tabby_cat_with_blue_eyes-3336579.jpg", title: "Tabby cat with blue eyes", author: "AdinaVoicu", source: "https://commons.wikimedia.org/wiki/File:Tabby_cat_with_blue_eyes-3336579.jpg", license: "CC0 1.0", licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/" },
] as const;

function commonsFilePath(src: string | null): string[] {
  try {
    if (!src) return [];
    const url = new URL(src);
    if (url.hostname !== "thumb.wikimedia.org" && url.hostname !== "upload.wikimedia.org") return [];
    return url.pathname.split("/").map(decodeURIComponent);
  } catch {
    return [];
  }
}

export default function LandingListingCredits({ photos, className }: { photos: (string | null)[]; className: string }) {
  const seenFiles = new Set(photos.flatMap(commonsFilePath));
  const credits = commonsCredits.filter(({ file }) => seenFiles.has(file));
  if (!credits.length) return null;
  return (
    <details className={className}>
      <summary>Listing photo credits</summary>
      <ul>
        {credits.map(({ file, title, author, source, license, licenseUrl }) => (
          <li key={file}><a href={source}>{title}</a> by {author}, <a href={licenseUrl}>{license}</a>. Shown cropped.</li>
        ))}
      </ul>
    </details>
  );
}
