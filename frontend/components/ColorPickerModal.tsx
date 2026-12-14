import { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import ColorPicker, {
  HueSlider,
  Panel1,
} from 'reanimated-color-picker';
import { theme } from '../constants/theme';

type ColorPickerModalProps = {
  visible: boolean;
  onClose: () => void;
  initialColor: string;
  onSelectColor: (hex: string) => void;
};

export default function ColorPickerModal({
  visible,
  onClose,
  initialColor,
  onSelectColor,
}: ColorPickerModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      {visible ? (
        <ColorPickerContent
          key={initialColor}
          initialColor={initialColor}
          onClose={onClose}
          onSelectColor={onSelectColor}
        />
      ) : null}
    </Modal>
  );
}

type ColorPickerContentProps = Pick<
  ColorPickerModalProps,
  'initialColor' | 'onClose' | 'onSelectColor'
>;

function ColorPickerContent({
  initialColor,
  onClose,
  onSelectColor,
}: ColorPickerContentProps) {
  const [currentHex, setCurrentHex] = useState(initialColor.toUpperCase());

  const handleUseColor = () => {
    onSelectColor(currentHex);
    onClose();
  };

  return (
    <View style={styles.backdrop}>
      <View style={styles.modalCard}>
        <Text style={styles.title}>Choose thread color</Text>
        <ColorPicker
          value={initialColor}
          onChangeJS={({ hex }) => setCurrentHex(hex.toUpperCase())}
          style={styles.picker}
        >
          <Panel1
            accessibilityLabel="Color spectrum"
            style={styles.spectrumPanel}
          />
          <HueSlider
            accessibilityLabel="Hue"
            style={styles.hueSlider}
          />
        </ColorPicker>
        <View style={styles.selectedColorRow}>
          <View
            style={[
              styles.selectedColorCircle,
              { backgroundColor: currentHex },
            ]}
          />
          <Text style={styles.hexText}>{currentHex}</Text>
        </View>
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            style={({ pressed }) => [
              styles.actionButton,
              styles.cancelButton,
              pressed && styles.buttonPressed,
            ]}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={handleUseColor}
            style={({ pressed }) => [
              styles.actionButton,
              styles.useButton,
              pressed && styles.buttonPressed,
            ]}
          >
            <Text style={styles.useText}>Use color</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
    backgroundColor: '#00000066',
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    padding: theme.spacing.lg,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.canvas,
  },
  title: {
    marginBottom: theme.spacing.md,
    color: theme.colors.ink,
    fontFamily: theme.fonts.bold,
    fontSize: theme.fontSizes.heading4,
  },
  picker: {
    width: '100%',
  },
  spectrumPanel: {
    height: 230,
    borderRadius: theme.radius.md,
    overflow: 'hidden',
  },
  hueSlider: {
    height: 36,
    marginTop: theme.spacing.md,
  },
  selectedColorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
    padding: theme.spacing.sm,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
  },
  selectedColorCircle: {
    width: 32,
    height: 32,
    borderWidth: 1,
    borderColor: '#BDBDBD',
    borderRadius: theme.radius.full,
  },
  hexText: {
    color: theme.colors.ink,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.body,
  },
  actions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.lg,
  },
  actionButton: {
    minHeight: 48,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.lg,
  },
  cancelButton: {
    backgroundColor: theme.colors.primarySoft,
  },
  useButton: {
    backgroundColor: theme.colors.primary,
  },
  cancelText: {
    color: theme.colors.primary,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.button,
  },
  useText: {
    color: theme.colors.onPrimary,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.fontSizes.button,
  },
  buttonPressed: {
    opacity: 0.78,
  },
});
