import type { APIRoute } from "astro";
import { SITE_DESCRIPTION, SITE_TITLE } from "../consts";
import { renderMediaCard } from "../utils/renderMediaCard";

export const GET: APIRoute = () => renderMediaCard(SITE_TITLE, SITE_DESCRIPTION);
