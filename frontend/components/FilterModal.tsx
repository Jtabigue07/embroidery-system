import { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { DesignFilters } from '../services/designService';
import { theme } from '../constants/theme';

type FilterModalProps = {
  visible: boolean;
  onClose: () => void;
  onApply: (filters: DesignFilters) => void;
  initialFilters?: DesignFilters;
};

export default function FilterModal({
  visible,
  onClose,
  onApply,
  initialFilters,
}: FilterModalProps) {
  const [color, setColor] = useState(initialFilters?.color || '');
  const [sort, setSort] = useState<DesignFilters['sort']>(
    initialFilters?.sort
  );

  const applyFilters = () => {
    onApply({
      ...(color.trim() ? { color: color.trim() } : {}),
      ...(sort ? { sort } : {}),
    });
    onClose();
  };

  const clearFilters = () => {
    setColor('');
    setSort(undefined);
    onApply({});
    onClose();
  };

  const toggleSort = (value: 'asc' | 'desc') => {
    setSort((currentSort) => (currentSort === value ? undefined : value));
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close filters"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.titleRow}>
            <Text style={styles.title}>Filter & Sort</Text>
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              hitSlop={10}
            >
              <Text style={styles.closeButton}>×</Text>
            </Pressable>
          </View>

          <Text style={styles.sectionTitle}>Color</Text>
          <TextInput
            style={styles.colorInput}
            value={color}
            onChangeText={setColor}
            placeholder="Color name or thread code"
            placeholderTextColor={theme.colors.stone}
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={styles.sectionTitle}>Sort by stitch count</Text>
          <View style={styles.sortRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: sort === 'asc' }}
              style={[
                styles.sortButton,
                sort === 'asc' && styles.sortButtonActive,
              ]}
              onPress={() => toggleSort('asc')}
            >
              <Text
                style={[
                  styles.sortButtonText,
                  sort === 'asc' && styles.sortButtonTextActive,
                ]}
              >
                Low to High ↑
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: sort === 'desc' }}
              style={[
                styles.sortButton,
                sort === 'desc' && styles.sortButtonActive,
              ]}
              onPress={() => toggleSort('desc')}
            >
              <Text
                style={[
                  styles.sortButtonText,
                  sort === 'desc' && styles.sortButtonTextActive,
                ]}
              >
                High to Low ↓
              </Text>
            </Pressable>
          </View>

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              style={styles.clearButton}
              onPress={clearFilters}
            >
              <Text style={styles.clearButtonText}>Clear</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              style={styles.applyButton}
              onPress={applyFilters}
            >
              <Text style={styles.applyButtonText}>Apply</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(26, 26, 26, 0.38)',
  },
  sheet: {
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 28,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    backgroundColor: theme.colors.canvas,
  },
  handle: {
    width: 42,
    height: 5,
    alignSelf: 'center',
    marginBottom: 18,
    borderRadius: 3,
    backgroundColor: '#D5D5D5',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  title: {
    color: theme.colors.ink,
    fontSize: 21,
    fontWeight: '700',
  },
  closeButton: {
    color: theme.colors.steel,
    fontSize: 29,
    lineHeight: 32,
  },
  sectionTitle: {
    marginBottom: 10,
    color: theme.colors.charcoal,
    fontSize: 15,
    fontWeight: '600',
  },
  colorInput: {
    minHeight: 48,
    marginBottom: 24,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: theme.colors.primarySoft,
    borderRadius: theme.radius.md,
    color: theme.colors.ink,
    fontSize: 15,
  },
  sortRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 28,
  },
  sortButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: theme.colors.primarySoft,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.canvas,
  },
  sortButtonActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.surface,
  },
  sortButtonText: {
    color: theme.colors.slate,
    fontSize: 13,
    fontWeight: '600',
  },
  sortButtonTextActive: {
    color: theme.colors.primary,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  clearButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderRadius: theme.radius.full,
  },
  clearButtonText: {
    color: theme.colors.primary,
    fontSize: 15,
    fontWeight: '700',
  },
  applyButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primary,
  },
  applyButtonText: {
    color: theme.colors.onPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
});
