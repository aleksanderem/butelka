import { useRef, useState } from "react";
import { Text, TextInput, View } from "react-native";

import { INPUT_AUTO_FOCUS, KeyboardModal } from "@/components/keyboard-modal";
import { NeonButton } from "@/components/neon-button";
import { t } from "@/game/ui-strings";
import { useIap } from "@/iap/use-iap";
import { neon } from "@/theme/colors";

type Status = "idle" | "ok" | "invalid";

interface ReviewerCodeModalProps {
  visible: boolean;
  onClose: () => void;
}

/** Małe okno z polem na kod; bez tytułu i opisu — nie zdradza, do czego służy. */
export function ReviewerCodeModal({ visible, onClose }: ReviewerCodeModalProps) {
  const { redeemReviewerCode } = useIap();
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const close = (): void => {
    setCode("");
    setStatus("idle");
    onClose();
  };

  const submit = async (): Promise<void> => {
    if (status === "ok") {
      close();
      return;
    }
    setBusy(true);
    const ok = await redeemReviewerCode(code);
    setBusy(false);
    setStatus(ok ? "ok" : "invalid");
  };

  return (
    <KeyboardModal
      initialFocusRef={inputRef}
      onBackdropPress={close}
      onRequestClose={close}
      visible={visible}
    >
      <View
        className="w-full max-w-xl gap-4 rounded-3xl p-5"
        style={{
          backgroundColor: neon.surface,
          borderColor: "rgba(139,92,246,0.4)",
          borderWidth: 1,
        }}
      >
        <TextInput
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect={false}
          autoFocus={INPUT_AUTO_FOCUS}
          maxLength={32}
          onChangeText={(v) => {
            setCode(v);
            if (status === "invalid") setStatus("idle");
          }}
          onSubmitEditing={() => void submit()}
          ref={inputRef}
          returnKeyType="done"
          spellCheck={false}
          value={code}
          style={{
            backgroundColor: "rgba(255,255,255,0.06)",
            borderColor: "rgba(255,255,255,0.14)",
            borderRadius: 16,
            borderWidth: 1,
            color: neon.white,
            fontSize: 16,
            paddingHorizontal: 16,
            paddingVertical: 14,
          }}
        />
        {status !== "idle" ? (
          <Text
            accessibilityLiveRegion="polite"
            className="text-sm font-semibold"
            style={{ color: status === "ok" ? neon.greenBright : neon.magenta }}
          >
            {status === "ok" ? t("reviewerCode.success") : t("reviewerCode.invalid")}
          </Text>
        ) : null}
        <NeonButton
          disabled={busy}
          label={t("reviewerCode.ok")}
          onPress={() => void submit()}
          variant="violet"
        />
      </View>
    </KeyboardModal>
  );
}
