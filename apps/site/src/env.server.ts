import { siteAddress } from "@/lib/site-address"

process.env.APP_URL = siteAddress(process.env)
