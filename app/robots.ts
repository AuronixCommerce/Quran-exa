import { SITE_ORIGIN } from "@/lib/quranexa/site-origin";
export default function robots(){return {rules:{userAgent:'*',allow:'/',disallow:['/api/','/*/ask','/*/profile','/*/settings','/*/bookmarks','/*/history','/*/admin','/*/login']},sitemap:`${SITE_ORIGIN}/sitemap.xml`};}
