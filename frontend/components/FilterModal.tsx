import { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { DesignFilters } from '../services/designService';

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

  useEffect(() => {
    if (visible) {
      setColor(initialFilters?.color || '');
      setSort(initialFilters?.sort);
    }
  }, [initialFilters?.color, initialFilters?.sort, visible]);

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
            placeholderTextColor="#858585"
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
    backgroundColor: 'rgba(0, 0, 0, 0.38)',
  },
  sheet: {
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 28,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    backgroundColor: '#FFFFFF',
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
    color: '#222222',
    fontSize: 21,
    fontWeight: '700',
  },
  closeButton: {
    color: '#666666',
    fontSize: 29,
    lineHeight: 32,
  },
  sectionTitle: {
    marginBottom: 10,
    color: '#333333',
    fontSize: 15,
    fontWeight: '600',
  },
  colorInput: {
    minHeight: 48,
    marginBottom: 24,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#DADADA',
    borderRadius: 9,
    color: '#222222',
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
    borderColor: '#DADADA',
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
  },
  sortButtonActive: {
    borderColor: '#2E7D32',
    backgroundColor: '#E8F3E9',
  },
  sortButtonText: {
    color: '#555555',
    fontSize: 13,
    fontWeight: '600',
  },
  sortButtonTextActive: {
    color: '#2E7D32',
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
    borderColor: '#2E7D32',
    borderRadius: 9,
  },
  clearButtonText: {
    color: '#2E7D32',
    fontSize: 15,
    fontWeight: '700',
  },
  applyButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
    borderRadius: 9,
    backgroundColor: '#2E7D32',
  },
  applyButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
