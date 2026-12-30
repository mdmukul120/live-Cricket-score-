// Vercel-এ framework=eleventy হিসেবে বিল্ড হয় —
// এই কনফিগ নিশ্চিত করে সব ফাইল (CSS/JS/JSON/SVG) হুবহু আউটপুটে কপি হবে,
// কোনো ফাইল প্রসেসিং (Liquid) ছাড়াই।
module.exports = function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy("index.html");
  eleventyConfig.addPassthroughCopy("style.css");
  eleventyConfig.addPassthroughCopy("app.js");
  eleventyConfig.addPassthroughCopy("manifest.json");
  eleventyConfig.addPassthroughCopy("icon.svg");
  eleventyConfig.addPassthroughCopy("vercel.json");

  return {
    dir: {
      input: ".",
      output: "_site",
    },
    // কোনো টেমপ্লেট প্রসেসিং নয় — শুধু passthrough কপি
    templateFormats: ["11ty.js"],
  };
};
