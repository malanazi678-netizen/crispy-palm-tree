import {continueRender, delayRender, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';

export const FONT = 'Alexandria';

const AR = 'U+0600-06FF,U+0750-077F,U+08A0-08FF,U+200C-200E,U+FB50-FDFF,U+FE70-FEFC';
const LAT = 'U+0000-00FF,U+2000-206F,U+2212';

const handle = delayRender('Loading Alexandria');
Promise.all(
	['500', '700', '900'].flatMap((w) => [
		loadFont({family: FONT, url: staticFile(`fonts/alexandria-arabic-${w}-normal.woff2`), weight: w, unicodeRange: AR}),
		loadFont({family: FONT, url: staticFile(`fonts/alexandria-latin-${w}-normal.woff2`), weight: w, unicodeRange: LAT}),
	]),
)
	.then(() => continueRender(handle))
	.catch((e) => {
		console.error(e);
		continueRender(handle);
	});
