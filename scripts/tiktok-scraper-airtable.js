// Airtable automation script for TikTok scraping
const inputConfig = input.config();
const videoUrl = inputConfig.video_url;

const apiToken = input.secret("APIFY_API_TOKEN");
const actorId = "clockworks~tiktok-video-scraper";

// Initialize default outputs
let outputData = {
  tiktok_handle: "",
  nickname: "",
  followers: 0,
  bio: "(Error fetching data)",
  email: "",
  instagram_handle: "",
};

try {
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

  // Prepare the request
  const inputData = {
    postURLs: [videoUrl],
    resultsPerPage: 1,
    scrapeRelatedVideos: false,
    shouldDownloadCovers: false,
    shouldDownloadSlideshowImages: false,
    shouldDownloadSubtitles: false,
    shouldDownloadVideos: false,
  };

  // Make the API call
  const response = await fetch(
    `https://api.apify.com/v2/acts/${actorId}/run-sync-get-dataset-items?token=${apiToken}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(inputData),
    }
  );

  if (!response.ok) {
    console.error(
      `API request failed: ${response.status} ${response.statusText}`
    );
  } else {
    const result = await response.json();

    // Process the results
    if (result && result.length > 0) {
      const video = result[0];
      const author = video.authorMeta;
      const bio = author.signature || "";

      // Extract emails and Instagram handles
      const emails = extractEmails(bio);
      const igHandles = extractInstagramHandles(bio);

      // Update output data
      outputData = {
        tiktok_handle: `${author.name}`,
        nickname: author.nickName,
        followers: author.fans,
        bio: bio || "(No bio)",
        email: emails[0] || "",
        instagram_handle: igHandles[0] ? `${igHandles[0]}` : "",
      };
    } else {
      console.error("No data found for the provided URL");
    }
  }
} catch (error) {
  console.error("Error in TikTok scraper:", error.message);
  // Keep default output values
}

// Always set outputs, even if there was an error
output.set("tiktok_handle", outputData.tiktok_handle);
output.set("nickname", outputData.nickname);
output.set("followers", outputData.followers);
output.set("bio", outputData.bio);
output.set("email", outputData.email);
output.set("instagram_handle", outputData.instagram_handle);
