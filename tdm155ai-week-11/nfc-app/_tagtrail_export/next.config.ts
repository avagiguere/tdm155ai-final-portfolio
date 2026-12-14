import path from "node:path";
export default {
  output: "export", basePath: "/semester-map/apps/tagtrail", trailingSlash: true, images: { unoptimized: true },
  turbopack: { root: path.resolve(__dirname, ".."), rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } } },
};
