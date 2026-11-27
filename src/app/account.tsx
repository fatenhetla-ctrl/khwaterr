import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import { Colors } from '../theme/colors';

export default function AccountScreen() {
  const router = useRouter();

  const [session, setSession] = useState<any>(null);
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [businessName, setBusinessName] = useState('');
  const [businessDescription, setBusinessDescription] = useState('');
  const [productsServices, setProductsServices] = useState('');
  const [targetAudience, setTargetAudience] = useState('');

  async function loadProfile(userId: string) {
    const { data, error } = await supabase
      .from('profiles')
      .select('business_name, business_description, products_services, target_audience')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      Alert.alert('تعذر تحميل الهوية التجارية', error.message);
      return;
    }

    setBusinessName(data?.business_name || '');
    setBusinessDescription(data?.business_description || '');
    setProductsServices(data?.products_services || '');
    setTargetAudience(data?.target_audience || '');
  }

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;

      const currentSession = data.session;
      setSession(currentSession);

      if (currentSession) {
        setEmail(currentSession.user.email || '');
        loadProfile(currentSession.user.id);
      }

      setChecking(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (!active) return;

        setSession(nextSession);

        if (nextSession) {
          setEmail(nextSession.user.email || '');
          setTimeout(() => {
            void loadProfile(nextSession.user.id);
          }, 0);
        } else {
          setBusinessName('');
          setBusinessDescription('');
          setProductsServices('');
          setTargetAudience('');
        }
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function handleSubmit() {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      Alert.alert('بيانات ناقصة', 'أدخل البريد الإلكتروني وكلمة المرور.');
      return;
    }

    if (password.length < 6) {
      Alert.alert('كلمة المرور', 'يجب ألا تقل عن 6 أحرف.');
      return;
    }

    setLoading(true);

    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
        });

        if (error) throw error;

        if (!data.session) {
          Alert.alert(
            'تحقق من بريدك الإلكتروني',
            'افتح رسالة التأكيد التي وصلتك، ثم ارجع إلى التطبيق وسجّل الدخول.'
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error) throw error;
      }
    } catch (error: any) {
      Alert.alert('تعذر إكمال العملية', error.message || 'حدث خطأ.');
    } finally {
      setLoading(false);
    }
  }

  async function saveProfile() {
    if (!session?.user?.id) return;

    setSaving(true);

    try {
      const { error } = await supabase.from('profiles').upsert(
        {
          id: session.user.id,
          business_name: businessName.trim(),
          business_description: businessDescription.trim(),
          products_services: productsServices.trim(),
          target_audience: targetAudience.trim(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      );

      if (error) throw error;

      Alert.alert('تم الحفظ', 'تم تحديث هويتك التجارية بنجاح.');
    } catch (error: any) {
      Alert.alert('تعذر حفظ الهوية', error.message || 'حاول مجددًا.');
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      Alert.alert('تعذر تسجيل الخروج', error.message);
      return;
    }

    router.replace('/');
  }

  if (checking) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color={Colors.primary} style={{ flex: 1 }} />
      </SafeAreaView>
    );
  }

  if (session) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.container}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>رجوع</Text>
          </Pressable>

          <Text style={styles.brand}>محتواي</Text>
          <Text style={styles.title}>حسابي</Text>
          <Text style={styles.subtitle}>
            بيانات حسابك وهويتك التجارية في مكان واحد.
          </Text>

          <View style={styles.accountCard}>
            <Text style={styles.label}>البريد الإلكتروني</Text>
            <Text style={styles.email}>{session.user.email}</Text>
          </View>

          <Text style={styles.sectionTitle}>هويتي التجارية</Text>
          <Text style={styles.helper}>
            احفظ معلومات مشروعك لتسهيل إنشاء محتوى مناسب له.
          </Text>

          <Text style={styles.label}>اسم المشروع أو النشاط</Text>
          <TextInput
            style={styles.input}
            value={businessName}
            onChangeText={setBusinessName}
            placeholder="اسم مشروعك"
            placeholderTextColor={Colors.muted}
            textAlign="right"
          />

          <Text style={styles.label}>نبذة عن المشروع</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            value={businessDescription}
            onChangeText={setBusinessDescription}
            placeholder="ماذا يقدم مشروعك؟"
            placeholderTextColor={Colors.muted}
            multiline
            textAlign="right"
          />

          <Text style={styles.label}>المنتجات أو الخدمات</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            value={productsServices}
            onChangeText={setProductsServices}
            placeholder="اكتب منتجاتك أو خدماتك"
            placeholderTextColor={Colors.muted}
            multiline
            textAlign="right"
          />

          <Text style={styles.label}>الجمهور المستهدف</Text>
          <TextInput
            style={styles.input}
            value={targetAudience}
            onChangeText={setTargetAudience}
            placeholder="من العملاء الذين تستهدفهم؟"
            placeholderTextColor={Colors.muted}
            textAlign="right"
          />

          <Pressable
            style={styles.primaryButton}
            onPress={saveProfile}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryText}>حفظ الهوية التجارية</Text>
            )}
          </Pressable>

          <Pressable style={styles.logoutButton} onPress={signOut}>
            <Text style={styles.logoutText}>تسجيل الخروج</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>رجوع</Text>
        </Pressable>

        <Text style={styles.brand}>محتواي</Text>
        <Text style={styles.title}>
          {mode === 'login' ? 'مرحبًا بعودتك' : 'أنشئ حسابك'}
        </Text>
        <Text style={styles.subtitle}>
          {mode === 'login'
            ? 'سجّل الدخول للوصول إلى أعمالك المحفوظة.'
            : 'أنشئ حسابًا لحفظ محتواك والوصول إليه لاحقًا.'}
        </Text>

        <Text style={styles.label}>البريد الإلكتروني</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="name@example.com"
          placeholderTextColor={Colors.muted}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          textAlign="left"
        />

        <Text style={styles.label}>كلمة المرور</Text>
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          placeholder="أدخل كلمة المرور"
          placeholderTextColor={Colors.muted}
          secureTextEntry
          autoCapitalize="none"
        />

        <Pressable
          style={styles.primaryButton}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryText}>
              {mode === 'login' ? 'تسجيل الدخول' : 'إنشاء الحساب'}
            </Text>
          )}
        </Pressable>

        <Pressable
          style={styles.switchButton}
          onPress={() => setMode(mode === 'login' ? 'signup' : 'login')}
        >
          <Text style={styles.switchText}>
            {mode === 'login'
              ? 'ليس لديك حساب؟ أنشئ حسابًا جديدًا'
              : 'لديك حساب بالفعل؟ سجّل الدخول'}
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flexGrow: 1, padding: 24, paddingBottom: 40 },
  back: { color: Colors.primary, fontSize: 15, marginBottom: 28 },
  brand: {
    color: Colors.primary,
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 24,
  },
  title: {
    color: Colors.text,
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'right',
  },
  subtitle: {
    color: Colors.muted,
    fontSize: 14,
    textAlign: 'right',
    lineHeight: 23,
    marginTop: 8,
    marginBottom: 24,
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'right',
    marginTop: 28,
  },
  helper: {
    color: Colors.muted,
    fontSize: 13,
    textAlign: 'right',
    marginTop: 7,
    marginBottom: 12,
  },
  accountCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 15,
    padding: 17,
  },
  email: {
    color: Colors.text,
    fontSize: 15,
    textAlign: 'right',
    fontWeight: '700',
  },
  label: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'right',
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    padding: 15,
    color: Colors.text,
    fontSize: 15,
  },
  multiline: { minHeight: 85, textAlignVertical: 'top' },
  primaryButton: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    padding: 17,
    alignItems: 'center',
    marginTop: 26,
  },
  primaryText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  switchButton: { padding: 18, alignItems: 'center' },
  switchText: { color: Colors.primary, fontWeight: '700', textAlign: 'center' },
  logoutButton: {
    borderWidth: 1,
    borderColor: Colors.danger,
    borderRadius: 14,
    padding: 15,
    alignItems: 'center',
    marginTop: 16,
  },
  logoutText: { color: Colors.danger, fontWeight: '800', fontSize: 15 },
});
