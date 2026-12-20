import type { MetadataRoute } from "next";
const publicOrigin = "https://www.digitalrajen.com";

export default function robots():MetadataRoute.Robots{return{rules:{userAgent:"*",allow:"/",disallow:["/api/","/admin/","/internal/"]},sitemap:`${publicOrigin}/sitemap.xml`,host:publicOrigin}}
