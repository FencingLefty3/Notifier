import { getDatabase } from "@netlify/database";

export default async (req) => {
    const { sql } = getDatabase()
    const { lists = [], items = [], join } = await req.json()
}