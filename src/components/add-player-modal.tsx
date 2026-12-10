import { useRef, useState } from "react";
import { Text, TextInput, View } from "react-native";

import { INPUT_AUTO_FOCUS, KeyboardModal } from "@/components/keyboard-modal";
import { NeonButton } from "@/components/neon-button";
import { t } from "@/game/ui-strings";
import { neon } from "@/theme/colors";

/** Modal dodawania gracza (tryb 1 telefon): input na imię + zatwierdzenie. */
export function AddPlayerModal({
  visible,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (name: string) => void;
}) {
  const [name, setName] = useState("");
  const inputRef = useRef<TextInput>(null);

  const submit = (): void => {
    onSubmit(name.trim());
    setName("");
    onClose();
  };

  const close = (): void => {
    setName("");
    onClose();
  };

  return (
    <KeyboardModal initialFocusRef={inputRef} onRequestClose={close} visible={visible}>
      <View
        className="w-full max-w-xl gap-4 rounded-3xl p-5"
        style={{
          backgroundColor: neon.surface,
          borderColor: "rgba(139,92,246,0.4)",
          borderWidth: 1,
        }}
      >
        <Text className="text-lg font-extrabold text-foreground">{t("addPlayerModal.title")}</Text>
        <TextInput
          autoFocus={INPUT_AUTO_FOCUS}
          maxLength={20}
          onChangeText={setName}
          onSubmitEditing={submit}
          placeholder={t("addPlayerModal.placeholder")}
          placeholderTextColor={neon.textMuted}
          ref={inputRef}
          returnKeyType="done"
          value={name}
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
        <View className="flex-row gap-3">
          <NeonButton
            className="flex-1"
            label={t("addPlayerModal.cancel")}
            onPress={close}
            variant="ghost"
          />
          <NeonButton
            className="flex-1"
            icon="person-add-outline"
            label={t("addPlayerModal.submit")}
            onPress={submit}
            variant="violet"
          />
        </View>
      </View>
    </KeyboardModal>
  );
}
