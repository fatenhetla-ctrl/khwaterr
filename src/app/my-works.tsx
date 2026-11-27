import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../theme/colors';
import { getMyCampaigns } from '../services/savedContents';

export default function MyWorksScreen() {
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getMyCampaigns();
      setItems(data);
    } catch (error: any) {
      setItems([]);
      if (error.message?.includes('تسجيل الدخول')) {
        router.replace('/account');
      } else {
        Alert.alert('تعذر تحميل الأعمال', error.message || 'حاول مجددًا.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );


  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>رجوع</Text>
        </Pressable>
        <Text style={styles.title}>أعمالي</Text>
      </View>

      {loading ? (
        <ActivityIndicator color={Colors.primary} style={{ marginTop: 50 }} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {items.length === 0 ? (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>لا توجد أعمال محفوظة بعد</Text>
              <Text style={styles.emptyText}>
                أنشئ محتواك واحفظه ليظهر هنا.
              </Text>
              <Pressable
                style={styles.button}
                onPress={() => router.push('/create')}
              >
                <Text style={styles.buttonText}>ابدأ الإنشاء</Text>
              </Pressable>
            </View>
          ) : (
            items.map((item) => (
              <Pressable
                key={item.id}
                style={styles.card}
                onPress={() =>
                  router.push({
                    pathname: '/work/[id]',
                    params: { id: item.id },
                  })
                }
              >
                <Text style={styles.cardTitle}>
                  {item.product || 'محتوى جديد'}
                </Text>
                <Text style={styles.cardSubtitle}>
                  {item.business || 'مشروعك'} · {item.platform || 'منصة غير محددة'}
                </Text>
                <Text style={styles.date}>
                  {new Date(item.created_at).toLocaleDateString('ar')}
                </Text>
              </Pressable>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: {
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  back: { color: Colors.primary, fontWeight: '700' },
  title: { color: Colors.text, fontSize: 22, fontWeight: '800' },
  content: { padding: 18, paddingBottom: 40 },
  empty: { alignItems: 'center', paddingTop: 100 },
  emptyTitle: { color: Colors.text, fontSize: 19, fontWeight: '800' },
  emptyText: { color: Colors.muted, marginTop: 10 },
  button: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 25,
    paddingVertical: 14,
    borderRadius: 13,
    marginTop: 24,
  },
  buttonText: { color: '#FFFFFF', fontWeight: '800' },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 18,
    marginBottom: 12,
  },
  cardTitle: { color: Colors.text, fontWeight: '800', fontSize: 17 },
  cardSubtitle: { color: Colors.muted, marginTop: 8 },
  date: { color: Colors.muted, fontSize: 12, marginTop: 12 },
});
