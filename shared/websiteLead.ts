/** The words before an album's web address (WEB-01), the same in the app and the static pages. */
export function websiteLead(albumTitle: string): string {
    return `Läs mer om ${albumTitle.trim()} här:`;
}
