import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { Modal, Platform, Pressable, StyleSheet, View, type TextInput } from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";

const BACKDROP = "rgba(4,2,10,0.8)";
/** Android: autoFocus w świeżo otwartym oknie Modal daje polu fokus bez klawiatury, a kolejne
 *  focus() na polu z fokusem nic nie robi. Dlatego autoFocus tylko poza Androidem, a na
 *  Androidzie pierwszy fokus dopiero po pokazaniu okna. */
export const INPUT_AUTO_FOCUS = Platform.OS !== "android";
const ANDROID_FOCUS_DELAY_MS = 300;

interface KeyboardModalProps {
  visible: boolean;
  /** Systemowe zamknięcie (Android „wstecz"). */
  onRequestClose: () => void;
  /** Stuknięcie w przyciemnione tło; brak = tło nie reaguje. */
  onBackdropPress?: () => void;
  /** Pole, które na Androidzie dostaje fokus po otwarciu okna (na iOS wystarcza autoFocus). */
  initialFocusRef?: RefObject<TextInput | null>;
  children: ReactNode;
}

/**
 * Wyśrodkowane okno z polem tekstowym, które ucieka przed klawiaturą.
 * - Przyciemnienie to osobna warstwa na cały ekran, NIEZALEŻNA od klawiatury.
 * - Unik klawiatury robi KeyboardAvoidingView z react-native-keyboard-controller (padding),
 *   który na Androidzie sam przechwytuje okno Modala (ustawia mu tryb „nie przesuwaj"
 *   i przekazuje ruch klawiatury), więc nie ma pętli zmiany wysokości jak w wersji z RN.
 * - Okno zajmuje cały ekran (statusBarTranslucent/navigationBarTranslucent), więc KAV stoi
 *   na górze ekranu i nie potrzebuje automaticOffset.
 */
export function KeyboardModal({
  visible,
  onRequestClose,
  onBackdropPress,
  initialFocusRef,
  children,
}: KeyboardModalProps) {
  const focusTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearFocusTimer = (): void => {
    if (focusTimer.current !== null) {
      clearTimeout(focusTimer.current);
      focusTimer.current = null;
    }
  };

  useEffect(() => clearFocusTimer, []);

  const onShow = (): void => {
    if (Platform.OS !== "android" || !initialFocusRef) return;
    clearFocusTimer();
    focusTimer.current = setTimeout(() => {
      focusTimer.current = null;
      initialFocusRef.current?.focus();
    }, ANDROID_FOCUS_DELAY_MS);
  };

  return (
    <Modal
      animationType="fade"
      navigationBarTranslucent
      onRequestClose={onRequestClose}
      onShow={onShow}
      statusBarTranslucent
      transparent
      visible={visible}
    >
      <View style={styles.root}>
        {onBackdropPress ? (
          <Pressable
            accessible={false}
            onPress={onBackdropPress}
            style={[StyleSheet.absoluteFill, styles.backdrop]}
          />
        ) : (
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.backdrop]} />
        )}
        <KeyboardAvoidingView behavior="padding" pointerEvents="box-none" style={styles.content}>
          {children}
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  backdrop: { backgroundColor: BACKDROP },
  content: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
  },
});
