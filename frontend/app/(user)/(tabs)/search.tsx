import axios from 'axios';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import DesignCard from '../../../components/DesignCard';
import { Design, getDesigns } from '../../../services/designService';

export default function SearchScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [designs, setDesigns] = useState<Design[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let isActive = true;
    setIsLoading(true);
    setErrorMessage('');

    const timeout = setTimeout(async () => {
      try {
        const results = await getDesigns({ search: query });
        if (isActive) {
          setDesigns(results);
        }
      } catch (error) {
        if (!isActive) return;

        if (axios.isAxiosError<{ message?: string }>(error)) {
          setErrorMessage(
            error.response?.data?.message ||
              'Unable to search designs. Check your connection and try again.'
          );
        } else {
          setErrorMessage(
            error instanceof Error ? error.message : 'Unable to search designs.'
          );
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }, 300);

    return () => {
      isActive = false;
      clearTimeout(timeout);
    };
  }, [query, retryCount]);

  const openDesign = (design: Design) => {
    router.push(`/(user)/design/${design._id}`);
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchBar}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput
          style={styles.input}
          value={query}
          onChangeText={setQuery}
          placeholder="Search designs or stitch count"
          placeholderTextColor="#858585"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="Search designs"
        />
        {query ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            onPress={() => setQuery('')}
            hitSlop={8}
          >
            <Text style={styles.clearButton}>×</Text>
          </Pressable>
        ) : null}
      </View>

      {isLoading ? (
        <View style={styles.stateContainer}>
          <ActivityIndicator size="large" color="#2E7D32" />
          <Text style={styles.stateText}>Searching designs...</Text>
        </View>
      ) : errorMessage ? (
        <View style={styles.stateContainer}>
          <Text style={styles.errorText}>{errorMessage}</Text>
          <Pressable
            accessibilityRole="button"
            style={styles.retryButton}
            onPress={() => setRetryCount((currentCount) => currentCount + 1)}
          >
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          style={styles.results}
          contentContainerStyle={[
            styles.resultsContent,
            designs.length === 0 && styles.emptyResults,
          ]}
          data={designs}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <DesignCard design={item} onPress={() => openDesign(item)} />
          )}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            designs.length > 0 ? (
              <Text style={styles.resultCount}>
                {designs.length} {designs.length === 1 ? 'design' : 'designs'}
              </Text>
            ) : undefined
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>⌕</Text>
              <Text style={styles.emptyText}>
                {query.trim()
                  ? `No designs found for '${query.trim()}'`
                  : 'Search by design name or stitch count.'}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 16,
    backgroundColor: '#F5F5F5',
  },
  searchBar: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    elevation: 1,
  },
  searchIcon: {
    marginRight: 10,
    color: '#2E7D32',
    fontSize: 26,
    lineHeight: 30,
  },
  input: {
    flex: 1,
    minHeight: 48,
    color: '#222222',
    fontSize: 15,
  },
  clearButton: {
    paddingLeft: 10,
    color: '#666666',
    fontSize: 26,
    lineHeight: 30,
  },
  results: {
    flex: 1,
  },
  resultsContent: {
    padding: 16,
    paddingTop: 8,
    paddingBottom: 28,
  },
  emptyResults: {
    flexGrow: 1,
  },
  resultCount: {
    marginBottom: 12,
    color: '#666666',
    fontSize: 13,
  },
  stateContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  stateText: {
    marginTop: 12,
    color: '#555555',
    fontSize: 15,
  },
  errorText: {
    color: '#B3261E',
    fontSize: 15,
    textAlign: 'center',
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
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyIcon: {
    marginBottom: 10,
    color: '#2E7D32',
    fontSize: 42,
  },
  emptyText: {
    color: '#666666',
    fontSize: 15,
    textAlign: 'center',
  },
});
