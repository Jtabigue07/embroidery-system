import axios from 'axios';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import {
  Design,
  getDesignById,
} from '../../../services/designService';

const getSwatchColor = (colorName: string, code: string) => {
  if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(code)) {
    return code;
  }

  const name = colorName.toLowerCase();
  if (name.includes('red')) return '#D32F2F';
  if (name.includes('blue')) return '#1976D2';
  if (name.includes('yellow') || name.includes('gold')) return '#F9A825';
  if (name.includes('purple') || name.includes('violet')) return '#7B1FA2';
  if (name.includes('black')) return '#212121';
  if (name.includes('white')) return '#FFFFFF';
  if (name.includes('orange')) return '#EF6C00';
  if (name.includes('pink')) return '#EC407A';
  if (name.includes('brown')) return '#795548';
  if (name.includes('green')) return '#2E7D32';
  return '#78909C';
};

export default function DesignDetailScreen() {
  const { id: routeId } = useLocalSearchParams<{ id: string }>();
  const id = Array.isArray(routeId) ? routeId[0] : routeId;
  const [design, setDesign] = useState<Design | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [imageFailed, setImageFailed] = useState(false);

  const loadDesign = useCallback(async () => {
    if (!id) {
      setErrorMessage('Design id is missing.');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    try {
      setDesign(await getDesignById(id));
      setImageFailed(false);
    } catch (error) {
      if (axios.isAxiosError<{ message?: string }>(error)) {
        setErrorMessage(
          error.response?.data?.message ||
            'Unable to load this design. Check your connection and try again.'
        );
      } else {
        setErrorMessage(
          error instanceof Error ? error.message : 'Unable to load this design.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDesign();
  }, [loadDesign]);

  if (isLoading) {
    return (
      <View style={styles.stateContainer}>
        <ActivityIndicator size="large" color="#2E7D32" />
        <Text style={styles.stateText}>Loading design...</Text>
      </View>
    );
  }

  if (errorMessage || !design) {
    return (
      <View style={styles.stateContainer}>
        <Text style={styles.errorTitle}>Design unavailable</Text>
        <Text style={styles.stateText}>
          {errorMessage || 'This design could not be found.'}
        </Text>
        <Pressable
          accessibilityRole="button"
          style={styles.retryButton}
          onPress={() => void loadDesign()}
        >
          <Text style={styles.retryText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {design.imageUrl && !imageFailed ? (
        <Image
          source={{ uri: design.imageUrl }}
          style={styles.heroImage}
          resizeMode="cover"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <View style={[styles.heroImage, styles.imagePlaceholder]}>
          <Text style={styles.placeholderIcon}>🧵</Text>
          <Text style={styles.placeholderText}>Image unavailable</Text>
        </View>
      )}

      <View style={styles.body}>
        <Text style={styles.title}>{design.title}</Text>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>
              {new Intl.NumberFormat().format(design.stitchCount)}
            </Text>
            <Text style={styles.statLabel}>Stitches</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>
              {design.width} × {design.height}
            </Text>
            <Text style={styles.statLabel}>Dimensions (mm)</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Color Guide</Text>
          {design.colorGuide?.length ? (
            design.colorGuide.map((color, index) => (
              <View
                key={`${color.code}-${index}`}
                style={styles.colorRow}
              >
                <View
                  style={[
                    styles.colorSwatch,
                    { backgroundColor: getSwatchColor(color.colorName, color.code) },
                    color.colorName.toLowerCase().includes('white') &&
                      styles.whiteSwatch,
                  ]}
                />
                <Text style={styles.colorText}>
                  <Text style={styles.colorNumber}>{index + 1}. </Text>
                  {color.colorName.trim() && color.code.trim()
                    ? `${color.colorName.trim()} - ${color.code.trim()}`
                    : color.colorName.trim() || color.code.trim()}
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.secondaryText}>No color guide provided.</Text>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notes</Text>
          <View style={styles.notesCard}>
            <Text style={styles.notesText}>
              {design.notes?.trim() || 'No notes provided.'}
            </Text>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: true }}
          disabled
          style={styles.downloadButton}
        >
          <Text style={styles.downloadText}>Download PDF</Text>
          <Text style={styles.comingSoon}>Coming soon</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  content: {
    paddingBottom: 32,
  },
  heroImage: {
    width: '100%',
    aspectRatio: 0.83,
    borderBottomRightRadius: 22,
    borderBottomLeftRadius: 22,
    backgroundColor: '#F5F5F5',
  },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderIcon: {
    fontSize: 48,
  },
  placeholderText: {
    marginTop: 8,
    color: '#777777',
    fontSize: 14,
  },
  body: {
    padding: 20,
  },
  title: {
    marginBottom: 18,
    color: '#222222',
    fontSize: 27,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    minHeight: 82,
    justifyContent: 'center',
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#F5F5F5',
  },
  statValue: {
    color: '#2E7D32',
    fontSize: 17,
    fontWeight: '700',
  },
  statLabel: {
    marginTop: 5,
    color: '#666666',
    fontSize: 12,
  },
  section: {
    marginBottom: 23,
  },
  sectionTitle: {
    marginBottom: 12,
    color: '#222222',
    fontSize: 19,
    fontWeight: '700',
  },
  colorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 42,
  },
  colorSwatch: {
    width: 22,
    height: 22,
    marginRight: 11,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.12)',
  },
  whiteSwatch: {
    borderColor: '#BDBDBD',
  },
  colorText: {
    color: '#444444',
    fontSize: 15,
  },
  colorNumber: {
    color: '#222222',
    fontWeight: '700',
  },
  secondaryText: {
    color: '#6A6A6A',
    fontSize: 14,
  },
  notesCard: {
    padding: 15,
    borderRadius: 10,
    backgroundColor: '#F5F5F5',
  },
  notesText: {
    color: '#555555',
    fontSize: 14,
    lineHeight: 21,
  },
  downloadButton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    borderRadius: 10,
    backgroundColor: '#E0E0E0',
  },
  downloadText: {
    color: '#757575',
    fontSize: 15,
    fontWeight: '700',
  },
  comingSoon: {
    color: '#757575',
    fontSize: 12,
  },
  stateContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    backgroundColor: '#FFFFFF',
  },
  stateText: {
    marginTop: 10,
    color: '#666666',
    fontSize: 15,
    textAlign: 'center',
  },
  errorTitle: {
    color: '#333333',
    fontSize: 19,
    fontWeight: '700',
  },
  retryButton: {
    marginTop: 18,
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 8,
    backgroundColor: '#2E7D32',
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
