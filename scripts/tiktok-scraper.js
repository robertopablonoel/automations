require("dotenv").config();
const https = require("https");

const apiToken = process.env.APIFY_API_TOKEN;
const actorId = "clockworks~tiktok-video-scraper";

if (!apiToken) {
  console.error("Error: APIFY_API_TOKEN not found in environment variables");
  process.exit(1);
}

const inputData = {
  postURLs: ["https://www.tiktok.com/t/ZP8SDuj2b/"],
  resultsPerPage: 1,
  scrapeRelatedVideos: false,
  shouldDownloadCovers: false,
  shouldDownloadSlideshowImages: false,
  shouldDownloadSubtitles: false,
  shouldDownloadVideos: false,
};

const postData = JSON.stringify(inputData);

const options = {
  hostname: "api.apify.com",
  port: 443,
  path: `/v2/acts/${actorId}/run-sync-get-dataset-items?token=${apiToken}`,
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(postData),
  },
};

const req = https.request(options, (res) => {
  let data = "";

  res.on("data", (chunk) => {
    data += chunk;
  });

  res.on("end", () => {
    if (data) {
      try {
        const result = JSON.parse(data);

        // Helper functions to extract emails and Instagram handles
        const extractEmails = (text) => {
          const emailRegex =
            /[a-zA-Z0-9][a-zA-Z0-9._%+-]*@[a-zA-Z0-9][a-zA-Z0-9.-]*\.[a-zA-Z]{2,}/gi;
          const matches = text.match(emailRegex) || [];
          // Filter out common false positives
          return matches.filter((email) => {
            // Remove trailing dots or underscores
            email = email.replace(/[._]+$/, "");
            // Basic validation
            return (
              !email.startsWith(".") &&
              !email.includes("..") &&
              email.split("@")[0].length > 0 &&
              email.split("@")[1].length > 3
            );
          });
        };

        const extractInstagramHandles = (text) => {
          const handles = new Set();

          // First, remove email addresses from the text to avoid false positives
          const textWithoutEmails = text.replace(
            /[a-zA-Z0-9][a-zA-Z0-9._%+-]*@[a-zA-Z0-9][a-zA-Z0-9.-]*\.[a-zA-Z]{2,}/gi,
            " "
          );

          // Various Instagram mention patterns
          const patterns = [
            // Direct @mention (but not part of an email)
            /(?:^|[^a-zA-Z0-9._%+-])@([a-zA-Z0-9_.]{1,30})\b/g,
            // IG/Insta/Instagram with colon, equals, or dash
            /(?:ig|insta|instagram)[\s:=\-]+@?([a-zA-Z0-9_.]{1,30})\b/gi,
            // Instagram URLs (including stories, reels, p/)
            /(?:instagram\.com|instagr\.am|ig\.me)\/(?:stories\/|reels\/|p\/)?([a-zA-Z0-9_.]{1,30})\b/gi,
            // Common variations without @
            /\b(?:follow me|find me|dm me)[\s:]+([a-zA-Z0-9_.]{1,30})\b/gi,
            // Emoji patterns 📷 IG:
            /[📷📸]\s*(?:ig)?[\s:]*@?([a-zA-Z0-9_.]{1,30})\b/gi,
            // "My IG" patterns
            /(?:my|mi)\s+(?:ig|insta|instagram)[\s:]+@?([a-zA-Z0-9_.]{1,30})\b/gi,
          ];

          patterns.forEach((pattern) => {
            const matches = [...textWithoutEmails.matchAll(pattern)];
            matches.forEach((match) => {
              const handle = match[1].toLowerCase();
              // Filter out common false positives and email domains
              if (
                handle &&
                handle.length >= 2 &&
                !handle.match(
                  /^(and|or|the|for|with|from|this|that|here|there|gmail|yahoo|hotmail|outlook|icloud|aol|protonmail|mail|email)$/i
                ) &&
                !handle.includes("..") &&
                !handle.startsWith(".") &&
                !handle.endsWith(".") &&
                !handle.includes(".com") &&
                !handle.includes(".org") &&
                !handle.includes(".net")
              ) {
                handles.add(handle);
              }
            });
          });

          return Array.from(handles);
        };

        // Extract and display TikTok profile info
        if (result && result.length > 0) {
          result.forEach((video, index) => {
            const author = video.authorMeta;
            const bio = author.signature || "";

            console.log(`\n--- TikTok Profile Info ---`);
            console.log(`Handle: @${author.name}`);
            console.log(`Nickname: ${author.nickName}`);
            console.log(`Followers: ${author.fans.toLocaleString()}`);
            console.log(`Bio: ${bio || "(No bio)"}`);

            // Extract emails and Instagram handles
            const emails = extractEmails(bio);
            const igHandles = extractInstagramHandles(bio);

            if (emails.length > 0) {
              console.log(`Email: ${emails[0]}`);
            }

            if (igHandles.length > 0) {
              console.log(`Instagram: @${igHandles[0]}`);
            }

            console.log(`---------------------------`);
          });
        } else {
          console.log("No data found for the provided URL");
        }
      } catch (error) {
        console.error("Error parsing response:", error.message);
        console.log("Raw response:", data);
      }
    } else {
      console.log("Empty response received");
    }
  });
});

req.on("error", (error) => {
  console.error("Request error:", error);
});

req.write(postData);
req.end();
