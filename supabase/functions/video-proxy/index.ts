import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }

  try {
    const url = Deno.env.get("VIDEO_SERVICE_URL");
    const token = Deno.env.get("VIDEO_SERVICE_TOKEN");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const auth = req.headers.get("Authorization") || "";

    if (!url || !token) {
      return Response.json(
        { error: "VIDEO_SERVICE_SECRETS_MISSING" },
        { status: 503, headers: cors },
      );
    }

    if (!supabaseUrl || !anonKey || !auth) {
      return Response.json(
        { error: "AUTH_CONFIGURATION_MISSING" },
        { status: 401, headers: cors },
      );
    }

    const supabase = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: auth } },
    });

    const { data: { user }, error } = await supabase.auth.getUser();

    if (error || !user) {
      return Response.json(
        { error: "UNAUTHORIZED" },
        { status: 401, headers: cors },
      );
    }

    const headers = {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };

    if (req.method === "GET") {
      const requestUrl = new URL(req.url);
      const id = String(requestUrl.searchParams.get("jobId") || "");

      if (!/^[a-f0-9-]{16,64}$/i.test(id)) {
        return Response.json(
          { error: "INVALID_JOB_ID" },
          { status: 400, headers: cors },
        );
      }

      const response = await fetch(
        `${url.replace(/\/$/, "")}/jobs/${encodeURIComponent(id)}`,
        { headers },
      );

      return new Response(await response.text(), {
        status: response.status,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    if (req.method !== "POST") {
      return Response.json(
        { error: "METHOD_NOT_ALLOWED" },
        { status: 405, headers: cors },
      );
    }

    const body = await req.json();

    if (body.action === "upload-scene-image") {
      const response = await fetch(
        `${url.replace(/\/$/, "")}/upload-scene-image`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            imageUrl: body.imageUrl,
            userId: user.id,
          }),
        },
      );

      return new Response(await response.text(), {
        status: response.status,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    if (body.action === "generate") {
      const response = await fetch(`${url.replace(/\/$/, "")}/render`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          title: body.title,
          scenes: body.scenes,
        }),
      });

      return new Response(await response.text(), {
        status: response.status,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    if (body.action === "status") {
      const id = String(body.jobId || "");

      if (!/^[a-f0-9-]{16,64}$/i.test(id)) {
        return Response.json(
          { error: "INVALID_JOB_ID" },
          { status: 400, headers: cors },
        );
      }

      const response = await fetch(
        `${url.replace(/\/$/, "")}/jobs/${encodeURIComponent(id)}`,
        { headers },
      );

      return new Response(await response.text(), {
        status: response.status,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    return Response.json(
      { error: "INVALID_ACTION" },
      { status: 400, headers: cors },
    );
  } catch (error) {
    console.error("video-proxy error:", error);
    return Response.json(
      { error: "VIDEO_PROXY_FAILED" },
      { status: 500, headers: cors },
    );
  }
});
