import { StyleSheet, Text, View } from 'react-native';
import AdminHeader from '../../components/AdminHeader';
import { theme } from '../../constants/theme';

export default function AdminSettingsScreen() {
  return (
    <View style={styles.container}>
      <AdminHeader title="Settings" />
      <View style={styles.content}>
        <Text style={styles.title}>Settings</Text>
        <Text style={styles.subtitle}>Settings will be available soon.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    color: theme.colors.charcoal,
    fontSize: theme.fontSizes.heading4,
    fontFamily: theme.fonts.bold,
  },
  subtitle: {
    marginTop: 8,
    color: theme.colors.stone,
    fontSize: theme.fontSizes.bodySmall,
    textAlign: 'center',
  },
});
