declare module "https://esm.sh/@supabase/supabase-js@2" {
  type AuthUserResult = {
    data: { user: { id: string } | null };
    error: { message: string } | null;
  };

  type KeyRow = {
    gemini_api_key?: string | null;
    grok_api_key?: string | null;
  };

  type SupabaseClient = {
    auth: {
      getUser: (jwt?: string) => Promise<AuthUserResult>;
    };
    from: (table: string) => {
      select: (columns: string) => {
        eq: (column: string, value: string) => {
          maybeSingle: () => Promise<{ data: KeyRow | null; error: { message: string } | null }>;
        };
      };
    };
  };

  export function createClient(
    supabaseUrl: string,
    supabaseKey: string,
    options?: { global?: { headers?: Record<string, string> } },
  ): SupabaseClient;
}

declare namespace Deno {
  namespace env {
    function get(key: string): string | undefined;
  }

  function serve(
    handler: (request: Request) => Response | Promise<Response>,
  ): void;
}
