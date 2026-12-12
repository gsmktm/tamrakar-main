export async function GET(){return Response.json({ok:true,service:"jhuto-v1",mode:process.env.NEXT_PUBLIC_DEMO_MODE||"true"})}
