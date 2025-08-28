// importiere puppeteer für web scraping und die ganzen type definitions
import puppeteer from "puppeteer";
import { extractJourneyDetailsFromUrl } from "../../../utils/journeyUtils";
import type { ParseUrlRequest, ParseUrlResponse, JourneyDetails } from "../../../types";

// post route für url-parsing mit types
export async function POST(request: Request): Promise<Response> {
	let url: string = '';

	try {
		const body: ParseUrlRequest = await request.json();
		url = body.url;

		if (!url) {
			return Response.json(
				{ error: "missing required parameter: url" },
				{ status: 400 }
			);
		}

		const finalUrl: string = await getResolvedUrl(url);
		const journeyDetails: JourneyDetails = extractJourneyDetailsFromUrl(finalUrl);

		return Response.json({
			success: true,
			journeyDetails: journeyDetails,
		});
	} catch (error: any) {
		console.error("error parsing url:", error);
		return Response.json(
			{ error: "failed to parse url", details: error.message },
			{ status: 500 }
		);
	}
}

// helper function um system chromium zu finden ohne child_process
function getSystemChromium(): string {
  const possiblePaths = [
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser', 
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/snap/bin/chromium',
    '/opt/google/chrome/chrome',
  ];

  if (process.env.CHROMIUM_PATH) {
    return process.env.CHROMIUM_PATH;
  }

  console.warn('Using fallback chromium path:', possiblePaths[0]);
  return possiblePaths[0];
}

// helper function um die aufgeloeste url zu bekommen
async function getResolvedUrl(url: string): Promise<string> {
	let browser: any;
	try {
		const launchOptions: any = {
			headless: true,
			args: [
				"--no-sandbox",
				"--disable-setuid-sandbox",
				"--disable-dev-shm-usage",
				"--disable-gpu",
			],
		};

		if (process.env.USE_SYSTEM_CHROMIUM === "true") {
            launchOptions.executablePath = getSystemChromium();
        } else if (
			process.env.NODE_ENV === "production" ||
			process.env.USE_CHROMIUM_PATH === "true"
		) {
			launchOptions.executablePath = "/usr/bin/chromium";
		}

		browser = await puppeteer.launch(launchOptions);
		const page = await browser.newPage();
		await page.setViewport({ width: 1366, height: 768 });
		
		// nur analytics blockieren, nicht css/fonts (die braucht die bahn seite)
		await page.setRequestInterception(true);
		page.on('request', (req) => {
			const url = req.url();
			if (
				url.includes('analytics') ||
				url.includes('tracking') ||
				url.includes('doubleclick') ||
				url.includes('googlesyndication') ||
				url.includes('facebook.com/tr') ||
				url.includes('google-analytics') ||
				url.includes('gtag') ||
				url.includes('googletagmanager')
			) {
				req.abort();
			} else {
				req.continue();
			}
		});

		let finalUrl: string = url;

		page.on("framenavigated", (frame: any) => {
			const frameUrl: string = frame.url();
			if (frameUrl.includes("fahrplan") && frameUrl.includes("#")) {
				finalUrl = frameUrl;
			}
		});

		page.on("response", (response: any) => {
			const responseUrl: string = response.url();
			if (responseUrl.includes("fahrplan/suche") && responseUrl.includes("#")) {
				finalUrl = responseUrl;
			}
		});

		await page.goto(url, {
			waitUntil: "domcontentloaded",
			timeout: 30000,
		});

		// warte auf mögliche redirects und javascript ausführung
		await new Promise((resolve) => setTimeout(resolve, 3000));

		const currentUrl: string = page.url();
		
		if (currentUrl !== url && currentUrl.includes("fahrplan")) {
			finalUrl = currentUrl;
		}

		return finalUrl;
	} catch (error: any) {
		console.error("browser error:", error);
		throw new Error(`browser navigation failed: ${error.message}`);
	} finally {
		if (browser) {
			await browser.close();
		}
	}
}
