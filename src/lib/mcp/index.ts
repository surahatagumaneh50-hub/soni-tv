import { auth, defineMcp } from "@lovable.dev/mcp-js";
import searchVideosTool from "./tools/search-videos";
import listLiveChannelsTool from "./tools/list-live-channels";
import listCoursesTool from "./tools/list-courses";
import listMyFavoritesTool from "./tools/list-my-favorites";
import addFavoriteTool from "./tools/add-favorite";

const projectRef = import.meta.env.VITE_SUPABASE_PROJECT_ID ?? "project-ref-unset";

export default defineMcp({
  name: "soni-tv",
  title: "SONI TV",
  version: "0.1.0",
  instructions:
    "Tools for SONI TV, a Soninke-language video platform. Search videos, list live channels and Learn Soninke courses, and read or add the signed-in user's favorites.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [
    searchVideosTool,
    listLiveChannelsTool,
    listCoursesTool,
    listMyFavoritesTool,
    addFavoriteTool,
  ],
});
