export default (req,res)=>res.json({url:(globalThis.Netlify?.env.toObject()||process.env).SUPABASE_URL,key:(globalThis.Netlify?.env.toObject()||process.env).SUPABASE_ANON_KEY});
