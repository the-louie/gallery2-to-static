/**
 * The "Om lanbilder" page and the logos/press page (PAGE-01): one source for the app
 * (`frontend/src/pages/AboutPage.tsx`) and the static HTML (`backend/pages.ts`). Texts come from the
 * interview with Louie, 2026-12-15. In a text, `[label](address)` is a link.
 */

/** The pages are about this site; a gallery with another name gets neither the pages nor the links. */
export const ABOUT_SITE_NAME = 'lanbilder.se';

export interface AboutPhoto {
    /** Path of the original below /g2data/albums/ */
    urlPath: string;
    /** Path of the thumbnail below /g2data/thumbnails/ (400 px on the long side) */
    thumb: string;
    /** Whether /g2data/resized/ has a 1024 px copy */
    resized: boolean;
    /** The photo's page in the gallery */
    page: string;
    width: number;
    height: number;
    alt: string;
    caption: string;
    /** Printed after the caption, e.g. "Foto: Louie" */
    credit: string;
}

export interface AboutFilm {
    id: string;
    title: string;
}

export type AboutBlock =
    | { type: 'h2'; text: string }
    | { type: 'p'; text: string }
    | { type: 'lead'; text: string }
    | { type: 'quote'; text: string }
    | { type: 'photos'; photos: AboutPhoto[]; hero?: boolean }
    | { type: 'downloads'; photos: AboutPhoto[] }
    | { type: 'films'; films: AboutFilm[] }
    | { type: 'facts'; facts: Array<[label: string, value: string]> }
    | { type: 'logos' }
    | { type: 'snippets' }
    | { type: 'mark'; text: string };

export interface AboutPage {
    path: string;
    title: string;
    description: string;
    /** Link-preview picture, site-relative */
    ogImage: string;
    blocks: AboutBlock[];
}

const DH = 'dreamhack/';

const HALL: AboutPhoto = {
    urlPath: `${DH}dhs09/louie/20090613/IMG_3272.jpg`, thumb: `${DH}dhs09/louie/20090613/t__IMG_3272.jpg`, resized: true,
    page: '/dreamhack/dreamhack_summer_09/louie/lordag/img_3272', width: 1280, height: 853,
    alt: 'En mörk hall sedd från läktaren: hundratals lysande skärmar i långa rader under taket',
    caption: 'D-hallen, DreamHack Summer 09', credit: 'Foto: Louie',
};
const STAGE: AboutPhoto = {
    urlPath: `${DH}dhs09/louie/20090613/IMG_3309.jpg`, thumb: `${DH}dhs09/louie/20090613/t__IMG_3309.jpg`, resized: true,
    page: '/dreamhack/dreamhack_summer_09/louie/lordag/img_3309', width: 1280, height: 853,
    alt: 'Rader av skärmar i en mörk hall, med scenen och två storbildsskärmar längst bort',
    caption: 'Scenen i D-hallen, DreamHack Summer 09', credit: 'Foto: Louie',
};
const PALLETS: AboutPhoto = {
    urlPath: `${DH}dhw05/Louie/051119/_MG_6686.JPG`, thumb: `${DH}dhw05/Louie/051119/t___MG_6686.JPG`, resized: true,
    page: '/dreamhack/dreamhack_winter_05/louie/2005-11-19/_mg_6686', width: 1280, height: 853,
    alt: 'En tom hall med betonggolv och en lång rad höga staplar med lastpallar',
    caption: '19 november 2005, före DreamHack Winter 05', credit: 'Foto: Louie',
};
const TABLES: AboutPhoto = {
    urlPath: `${DH}dhs06/crew/louie/20060615/_MG_9954.JPG`, thumb: `${DH}dhs06/crew/louie/20060615/t___MG_9954.JPG`, resized: true,
    page: '/dreamhack/dreamhack_summer_06/crewbilder/louie/torsdag_15_6/_mg_9954', width: 3456, height: 2304,
    alt: 'Långa rader av tomma bord i en stor hall',
    caption: 'Borden står klara, DreamHack Summer 06', credit: 'Foto: Louie',
};
const CRT: AboutPhoto = {
    urlPath: `${DH}dhs06/crew/louie/20060617/_MG_0719.JPG`, thumb: `${DH}dhs06/crew/louie/20060617/t___MG_0719.JPG`, resized: true,
    page: '/dreamhack/dreamhack_summer_06/crewbilder/louie/lordag_17_6/_mg_0719', width: 1409, height: 1024,
    alt: 'En tjock bildskärm på asfalten framför en hög med väskor, sovsäckar och datorlådor',
    caption: 'Packningen, DreamHack Summer 06', credit: 'Foto: Louie',
};
const SCREENS: AboutPhoto = {
    urlPath: `${DH}dhs10/louie/20100617/IMG_3195.jpg`, thumb: `${DH}dhs10/louie/20100617/t__IMG_3195.jpg`, resized: false,
    page: '/dreamhack/dreamhack_summer_2010/louie/day_-2/img_3195', width: 1024, height: 683,
    alt: 'Släckta bildskärmar på rad på ett mattgolv',
    caption: 'Två dagar före start, DreamHack Summer 2010', credit: 'Foto: Louie',
};
const RWLAN: AboutPhoto = {
    urlPath: 'rwlan/rwlan1/rwlan1louie/24782711f.jpg', thumb: 'rwlan/rwlan1/rwlan1louie/t__24782711f.jpg', resized: true,
    page: '/rw-lan/rw-lan_1/louie/24782711f', width: 1520, height: 1008,
    alt: 'Några personer vid datorer i en lokal med graffiti på väggarna',
    caption: 'RW-LAN 1', credit: 'Foto: Louie',
};
const LOUIE: AboutPhoto = {
    urlPath: `${DH}dhs2002/louiedhw02/l75n5048.jpg`, thumb: `${DH}dhs2002/louiedhw02/t__l75n5048.jpg`, resized: true,
    page: '/dreamhack/dreamhack_summer_02/louie/l75n5048', width: 1520, height: 1008,
    alt: 'Louie skrattar vid ett bord i hallen, med folk och bord bakom sig',
    caption: 'Louie, DreamHack Summer 02', credit: 'Ur Louies album',
};
const GEA: AboutPhoto = {
    urlPath: `${DH}dhs2002/dhs02hulta/3_DSCF0031.jpg`, thumb: `${DH}dhs2002/dhs02hulta/t__3_DSCF0031.jpg`, resized: false,
    page: '/dreamhack/dreamhack_summer_02/hulta/3_dscf0031', width: 1024, height: 768,
    alt: 'gEA i profil, med glasögon och skägg, utomhus i skymningen',
    caption: 'gEA, DreamHack Summer 02', credit: 'Foto: Hulta',
};
const SCREEN_TEXT = 'Vill ni äta och ta ut pengar så finns vägbeskrivningar på http://www.lana.nu';
const GUIDE_SCREENS: AboutPhoto[] = [
    {
        urlPath: `${DH}dhs2002/dhs02hulta/3_DSCF0023.jpg`, thumb: `${DH}dhs2002/dhs02hulta/t__3_DSCF0023.jpg`, resized: false,
        page: '/dreamhack/dreamhack_summer_02/hulta/3_dscf0023', width: 1024, height: 768,
        alt: 'Storbildsskärmen ovanför scenen visar lana.nu:s logotyp och texten "din dreamhack guide"; en grupp står på scenen',
        caption: 'lana.nu på storbildsskärmen, DreamHack Summer 02', credit: 'Foto: Hulta',
    },
    {
        urlPath: `${DH}dhs2002/dhs02hulta/DSCF0031.jpg`, thumb: `${DH}dhs2002/dhs02hulta/t__DSCF0031.jpg`, resized: false,
        page: '/dreamhack/dreamhack_summer_02/hulta/dscf0031', width: 1024, height: 768,
        alt: `Storbildsskärmen på hallens vägg med texten "${SCREEN_TEXT}"`,
        caption: 'Guiden på storbildsskärmen, DreamHack Summer 02', credit: 'Foto: Hulta',
    },
    {
        urlPath: `${DH}dhs2002/louiedhw02/l75n5056.jpg`, thumb: `${DH}dhs2002/louiedhw02/t__l75n5056.jpg`, resized: true,
        page: '/dreamhack/dreamhack_summer_02/louie/l75n5056', width: 1520, height: 1008,
        alt: `Storbildsskärmen i en mörk hall med texten "${SCREEN_TEXT}"`,
        caption: 'Guiden på storbildsskärmen, DreamHack Summer 02', credit: 'Ur Louies album',
    },
];
const webcam = (n: string, alt: string, caption: string): AboutPhoto => ({
    urlPath: `${DH}dhw02/dhw02kund/PB2600${n}.jpg`, thumb: `${DH}dhw02/dhw02kund/t__PB2600${n}.jpg`, resized: false,
    page: `/dreamhack/dreamhack_winter_02/kundvagn/pb2600${n}`, width: 800, height: 600, alt, caption, credit: 'Foto: Kundvagn',
});

/** Shown on both pages; counted in the gallery on the date given with them. */
const PICTURES = '57\u00a0290';
const ALBUMS = '1\u00a0392';
const COUNTED = '15 december 2026';

const CONTACT = '[louie@lana.nu](mailto:louie@lana.nu)';

export const ABOUT_PAGE: AboutPage = {
    path: '/om/',
    title: 'Om lanbilder',
    description: 'Hur ett källar-LAN, en förening och tre gamla videokameror blev ett bildarkiv med över 57\u00a0000 bilder från LAN-partyn.',
    ogImage: `/g2data/resized/${HALL.urlPath}`,
    blocks: [
        { type: 'lead', text: `lanbilder.se är ett bildarkiv från LAN-partyn. Här finns ${PICTURES} bilder i ${ALBUMS} album, de flesta från 00-talet, tagna av dem som var där.` },
        { type: 'photos', photos: [HALL], hero: true },

        { type: 'h2', text: 'Det började i källare' },
        { type: 'p', text: 'I slutet av 90-talet bar ett kompisgäng i Jönköping ner sina datorer i varandras källare och spelade. I januari 2000 blev gänget RabbitWalker. Namnet betyder ingenting. Det är nonsens i samma anda som bunny hopping, hopptricket i Quake.' },
        { type: 'p', text: 'Första mötet hölls i en liten stuga i skogen. Samma höst fick vi en egen lokal i Öxnehaga, och i mars 2001 blev vi en riktig förening. Då gick det att söka bidrag, och vi köpte tre switchar.' },
        { type: 'p', text: 'Vi var 10 till 15 från början och 25 till 30 som mest. Våra egna partyn hette [RW-LAN](/rw-lan/): ungefär 50 platser, film, biljard och pingis. Namnet RabbitWalker lever kvar hos ett löst gäng som tävlar i datasäkerhet, i så kallade CTF:er.' },
        { type: 'photos', photos: [RWLAN] },

        { type: 'h2', text: 'lana.nu och guiden till DreamHack' },
        { type: 'p', text: 'Domänen lana.nu hörde först till LAN-partyt [Nässlan](/nasslan/). När de skaffade nasslan.nu fick vi den i present. Från 2002 skrev vi nyheter där och höll en kalender över kommande LAN. Vi var 5 till 10 personer, och Louie skötte det mesta av den dagliga uppdateringen.' },
        { type: 'p', text: 'Det första projektet var en guide till DreamHack. Det var ont om information om var man kunde äta och vad som fanns utanför hallarna, och när partyt väl var igång uppdaterades DreamHacks egen sida knappt. I april 2002 gick vi därför runt Elmia med digitalkameror, fickur och GPS och samlade menyer. Guiden spred sig så att DreamHacks support satte upp skyltar om den vid sin disk.' },
        { type: 'photos', photos: GUIDE_SCREENS },
        { type: 'p', text: 'lana.nu tog slut när ålder, familj och annat fick gå före.' },

        { type: 'h2', text: 'Först in, sist ut' },
        { type: 'p', text: 'När DreamHack kom till Jönköping ville vi visa hela förloppet, även dagarna innan dörrarna öppnade. Louie och gEA startade ett webbkamerateam på två, tre personer som försökte vara först på plats och sist därifrån.' },
        { type: 'photos', photos: [LOUIE, GEA] },
        { type: 'p', text: 'När vi kom fanns det bara en enorm hög med lastpallar mitt på golvet. Det var kallt och det ekade. När allt var över såg det likadant ut.' },
        { type: 'photos', photos: [PALLETS] },
        { type: 'p', text: 'Första gången, på DreamHack Winter 2002, hade vi tre videokameror från 90-talet och en Pentium II som sparade en bild i minuten i en vecka. Det blev 31\u00a0840 bilder.' },
        { type: 'photos', photos: [
            webcam('12', 'En videokamera på stativ ovanför långa rader av tomma bord', 'Utsikten från kameraplatsen'),
            webcam('18', 'En videokamera fasttejpad på en takbalk', 'Silvertejp höll den på plats'),
            webcam('19', 'Två videokameror riktade ut över hallen', 'Två av de tre kamerorna, 2002'),
        ] },
        { type: 'p', text: 'Sommaren därpå dog huvudkameran och en annan välte. Till vintern 2003 sponsrade Axis med riktiga nätverkskameror. En av dem såg i mörker med nära infrarött ljus, och det förändrade allt.' },
        { type: 'p', text: 'Flest tittare hade vi under veckan när partyt byggdes upp. Då satt deltagarna hemma och tittade medan de väntade på att få åka. Bilderna blev också fyra timelapse-filmer:' },
        { type: 'films', films: [
            { id: '4PJjDDDmT3s', title: 'DreamHack Winter 2002' },
            { id: '3Ay0INIviis', title: 'DreamHack Summer 2003' },
            { id: 'rFDwg5fARBs', title: 'DreamHack Winter 2003' },
            { id: 'JanoLaGKyL8', title: 'DreamHack Summer 2004' },
        ] },

        { type: 'h2', text: 'Alla fick ett album' },
        { type: 'p', text: 'Webbkamerateamet växte till ett fototeam på fyra till sex personer. Först sponsrade Canon med kameror, sedan köpte DreamHack tre EOS 10D som teamet fick använda.' },
        { type: 'p', text: 'Det fanns inget bra ställe för så många bilder. Flickr var en enda lång ström, och vi ville ha ordning. Därför hamnade allt på lanbilder.se, som hade vuxit fram bredvid lana.nu. Den som ville ha ett eget album mejlade adressen högst upp på sidan. Många i crew och bland deltagarna gjorde det, och vi behövde aldrig säga nej till någon.' },
        { type: 'photos', photos: [CRT] },
        { type: 'p', text: 'Runt 2003 till 2005 hade sidan omkring 100\u00a0000 besök under vart och ett av de största partyna. Vi kallade den världens största samling LAN-bilder, hälften sant och hälften med glimten i ögat. Det fanns ju ingen annan. Knappt två tredjedelar av bilderna kommer från [DreamHack](/dreamhack/), och det största partyt i arkivet är [DreamHack Winter 06](/dreamhack/dreamhack_winter_06/) med 4\u00a0303 bilder.' },

        { type: 'h2', text: 'De stilla åren' },
        { type: 'p', text: 'Omkring 2006 klev Louie och gEA av. Ålder och familj igen. Louie hade ena foten kvar i DreamHacks nätverksteam ända tills DreamHack lämnade Jönköping.' },
        { type: 'p', text: '00-talets LAN-våg ebbade ut. De som hade ordnat partyn slutade, och vi orkade inte leta upp nästa generation, så det kom allt färre nya bilder. Sidan gick på Menalto Gallery, ett PHP-program som till slut inte utvecklades längre. När det blev en säkerhetsrisk gjorde vi om allt till en statisk kopia, och så fick den stå.' },

        { type: 'h2', text: 'En fråga vid lunchen' },
        { type: 'p', text: 'På [Glitched](/glitched/) 2025 åt vi lunch med Greykarn, gammal DreamHack-räv och en av Glitcheds tre grundare. Han undrade om sidan med bilderna från DreamHack förr i tiden också kunde ha bilderna från nästa generations stora LAN.' },
        { type: 'p', text: 'Det var knuffen som behövdes. 2026 byggdes hela lanbilder.se om. Temat Classic ser fortfarande ut som sidan gjorde 2006.' },
        { type: 'p', text: `Glitched var först ut med nya bilder, och vi hoppas på fler. Ordnar du LAN, eller har du gamla bilder på en disk någonstans? Mejla ${CONTACT} så får du ett album.` },

        { type: 'mark', text: 'Logotypen är en hall full av skärmar, med storbilden längst fram. Den finns att ladda ner på sidan [Logotyper och press](/om/press/), tillsammans med pressbilder och kod för den som vill länka hit.' },
    ],
};

export const PRESS_PAGE: AboutPage = {
    path: '/om/press/',
    title: 'Logotyper och press',
    description: 'Logotyper i SVG och PNG, kod för att länka till lanbilder.se, fakta och pressbilder.',
    ogImage: `/g2data/resized/${HALL.urlPath}`,
    blocks: [
        { type: 'lead', text: `Hämta det du behöver för att länka till lanbilder.se eller skriva om oss. Hela historien står på [Om lanbilder](/om/). Frågor besvaras av Louie på ${CONTACT}.` },

        { type: 'h2', text: 'Logotyper' },
        { type: 'p', text: 'Använd i första hand den svartvita. Färgversionen passar där det redan finns färg. Välj den ljusa varianten på mörk bakgrund, och ändra inte former eller färger.' },
        { type: 'logos' },

        { type: 'h2', text: 'Länka till oss' },
        { type: 'p', text: 'Kopiera koden och klistra in den på din sida, till exempel i sidfoten.' },
        { type: 'snippets' },

        { type: 'h2', text: 'Kort om lanbilder.se' },
        { type: 'p', text: 'Texten är fri att använda:' },
        { type: 'quote', text: `lanbilder.se är ett bildarkiv från LAN-partyn, startat i början av 00-talet av medlemmar i LAN-föreningen RabbitWalker i Jönköping. Besökare, crew och fotografer har fyllt det med ${PICTURES} bilder. Knappt två tredjedelar kommer från DreamHack. 2026 byggdes sidan om, och sedan dess finns där också bilder från Glitched.` },
        { type: 'facts', facts: [
            ['Bilder', PICTURES],
            ['Album', ALBUMS],
            ['Från DreamHack', '37\u00a0202 bilder'],
            ['Största partyt', 'DreamHack Winter 06, 4\u00a0303 bilder'],
            ['Drivs av', 'Louie'],
            ['Räknat', COUNTED],
        ] },

        { type: 'h2', text: 'Pressbilder' },
        { type: 'p', text: `Bilderna får användas i artiklar om lanbilder.se och om LAN-partyn. Ange ”Foto: Louie / lanbilder.se”. Övriga bilder i galleriet tillhör dem som tog dem, så fråga oss först.` },
        { type: 'downloads', photos: [HALL, STAGE, TABLES, PALLETS, SCREENS] },
    ],
};

export const ABOUT_PAGES: readonly AboutPage[] = [ABOUT_PAGE, PRESS_PAGE];

/** The about or press page at a pathname (with or without the trailing slash), else null. */
export function aboutPageAt(pathname: string): AboutPage | null {
    const p = `${pathname.replace(/\/+$/, '')}/`;
    return ABOUT_PAGES.find((page) => page.path === p) ?? null;
}

export type InlinePart = string | { label: string; href: string };

/** Splits a text at its `[label](address)` links. */
export function inlineParts(text: string): InlinePart[] {
    const parts: InlinePart[] = [];
    let last = 0;
    for (const m of text.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)) {
        if (m.index > last) parts.push(text.slice(last, m.index));
        parts.push({ label: m[1]!, href: m[2]! });
        last = m.index + m[0].length;
    }
    if (last < text.length) parts.push(text.slice(last));
    return parts;
}

/** A photo's large picture: the 1024 px copy when there is one, else the original. */
export function aboutPhotoSrc(photo: AboutPhoto): string {
    return `/g2data/${photo.resized ? 'resized' : 'albums'}/${photo.urlPath}`;
}

export interface LogoFile {
    /** File name in /logo/, without .svg */
    file: string;
    label: string;
    /** For dark backgrounds */
    dark: boolean;
    width: number;
    height: number;
}

/** The logos of the press page, as shipped in frontend/public/logo/. Sizes: the height they are shown at. */
export const LOGO_GROUPS: ReadonlyArray<{ title: string; kind: 'logo' | 'mark' | 'icon'; files: LogoFile[] }> = [
    { title: 'Med text', kind: 'logo', files: [
        { file: 'lanbilder-logo', label: 'Svart', dark: false, width: 389, height: 56 },
        { file: 'lanbilder-logo-dark', label: 'Vit', dark: true, width: 389, height: 56 },
        { file: 'lanbilder-logo-color', label: 'Färg', dark: false, width: 389, height: 56 },
        { file: 'lanbilder-logo-color-dark', label: 'Färg, mörk bakgrund', dark: true, width: 389, height: 56 },
    ] },
    { title: 'Bara märket', kind: 'mark', files: [
        { file: 'lanbilder-mark', label: 'Svart', dark: false, width: 112, height: 112 },
        { file: 'lanbilder-mark-dark', label: 'Vit', dark: true, width: 112, height: 112 },
        { file: 'lanbilder-mark-color', label: 'Färg', dark: false, width: 112, height: 112 },
        { file: 'lanbilder-mark-color-dark', label: 'Färg, mörk bakgrund', dark: true, width: 112, height: 112 },
    ] },
    { title: 'Små storlekar, ritade för 24 och 16 pixlar', kind: 'icon', files: [
        { file: 'lanbilder-icon-24px', label: '24 px svart', dark: false, width: 24, height: 24 },
        { file: 'lanbilder-icon-24px-dark', label: '24 px vit', dark: true, width: 24, height: 24 },
        { file: 'lanbilder-icon-16px', label: '16 px svart', dark: false, width: 16, height: 16 },
        { file: 'lanbilder-icon-16px-dark', label: '16 px vit', dark: true, width: 16, height: 16 },
    ] },
];

/** The code a site copies to link here. SVG: raster pictures are blocked on other sites (hotlink rule). */
export const LINK_SNIPPETS: ReadonlyArray<{ label: string; dark: boolean; file: string; width: number; height: number; html: string }> = [
    { label: 'Logotyp på ljus bakgrund', dark: false, file: 'lanbilder-logo', width: 222, height: 32 },
    { label: 'Logotyp på mörk bakgrund', dark: true, file: 'lanbilder-logo-dark', width: 222, height: 32 },
    { label: 'Liten ikon', dark: false, file: 'lanbilder-icon-24px', width: 24, height: 24 },
].map((s) => ({ ...s, html: `<a href="https://lanbilder.se/"><img src="https://lanbilder.se/logo/${s.file}.svg" alt="lanbilder.se" width="${s.width}" height="${s.height}"></a>` }));
