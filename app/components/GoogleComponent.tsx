"use client";

import {
  GoogleLogin,
  GoogleOAuthProvider,
} from "@react-oauth/google";

type GoogleButtonProps = {
  onCredential: (credential: string) => void;
  onError: () => void;
};

export function GoogleButton({
  onCredential,
  onError,
}: GoogleButtonProps) {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  if (!clientId) {
    return (
      <p className="text-sm text-navy/60">
        A entrada com Google está indisponível.
      </p>
    );
  }

  return (
    <GoogleOAuthProvider
      clientId={clientId}
      locale="pt"
      onScriptLoadError={onError}
    >
      <div>
        <GoogleLogin
          onSuccess={(response) => {
            if (response.credential) {
              onCredential(response.credential);
            } else {
              onError();
            }
          }}
          onError={onError}
          shape="pill"
          text="continue_with"
        />
      </div>
    </GoogleOAuthProvider>
  );
}