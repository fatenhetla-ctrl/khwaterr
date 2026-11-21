import React, { useCallback, useState } from 'react';
import { Text, TouchableOpacity } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { ActionButton, Card, ErrorText, Heading, Muted, Screen } from '../components/ui';
import { getMyCampaigns } from '../services/savedContents';
import { Colors } from '../theme/colors';

export default function MyWorksScreen() {
  const [items, setItems] = useState<any[]>([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setBusy(true); setError('');
    try { setItems(await getMyCampaigns()); }
    catch (e: any) { setError(e.message || 'تعذر تحميل الأعمال.'); }
    finally { setBusy(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <Screen>
      <Heading>أعمالي</Heading>
      <ActionButton title="إنشاء محتوى جديد" onPress={() => router.push('/create')} />
      {busy && <Muted>جارٍ تحميل الأعمال...</Muted>}
      {!!error && <ErrorText>{error}</ErrorText>}
      {!busy && !error && items.length === 0 && (
        <Card><Muted>لا توجد أعمال محفوظة حتى الآن.</Muted></Card>
      )}
      {items.map((item) => (
        <TouchableOpacity key={item.id} activeOpacity={0.8}
          onPress={() => router.push({ pathname: '/work/[id]', params: { id: String(item.id) } })}>
          <Card>
            <Text style={{ color: Colors.dark, fontWeight: '800', fontSize: 17, textAlign: 'right' }}>
              {item.business || 'محتوى محفوظ'}
            </Text>
            <Muted>{item.product || item.platform || 'اضغط لعرض التفاصيل'}</Muted>
            <Muted>{item.created_at ? new Date(item.created_at).toLocaleDateString('ar') : ''}</Muted>
          </Card>
        </TouchableOpacity>
      ))}
    </Screen>
  );
}
