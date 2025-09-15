require("dotenv").config();
const https = require("https");

const apiToken = process.env.APIFY_API_TOKEN;
const actorId = "clockworks~tiktok-video-scraper";

if (!apiToken) {
  console.error("Error: APIFY_API_TOKEN not found in environment variables");
  process.exit(1);
}

const inputData = {
  postURLs: ["https://www.tiktok.com/t/ZT6oUKmTc/"],
  resultsPerPage: 100,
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
        
        // Extract and display TikTok profile info
        if (result && result.length > 0) {
          result.forEach((video, index) => {
            const author = video.authorMeta;
            console.log(`\n--- TikTok Profile Info ---`);
            console.log(`Handle: @${author.name}`);
            console.log(`Nickname: ${author.nickName}`);
            console.log(`Followers: ${author.fans.toLocaleString()}`);
            console.log(`Bio: ${author.signature || "(No bio)"}`);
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
