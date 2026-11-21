import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { supabase } from '../lib/supabase';
import { ActionButton, Card, ErrorText, Field, Heading, Muted, Screen } from '../components/ui';
import { Colors } from '../theme/colors';

export default function AccountScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessDescription, setBusinessDescription] = useState('');
  const [productsServices, setProductsServices] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function loadProfile() {
    const { data } = await supabase.auth.getUser();
    const user = data.user;
    setUserEmail(user?.email ?? '');
    if (!user) return;

    const { data: profile } = await supabase
      .from('profiles')
      .select('business_name,business_description,products_services,target_audience')
      .eq('id', user.id)
      .maybeSingle();

    if (profile) {
      setBusinessName(profile.business_name ?? '');
      setBusinessDescription(profile.business_description ?? '');
      setProductsServices(profile.products_services ?? '');
      setTargetAudience(profile.target_audience ?? '');
    }
  }

  useEffect(() => {
    loadProfile();
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email ?? '');
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function signIn() {
    setBusy(true); setError(''); setMessage('');
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      await loadProfile();
      setMessage('تم تسجيل الدخول.');
    } catch (e: any) { setError(e.message || 'تعذر تسجيل الدخول.'); }
    finally { setBusy(false); }
  }

  async function signUp() {
    setBusy(true); setError(''); setMessage('');
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(), password,
      });
      if (error) throw error;
      if (data.session) {
        setMessage('تم إنشاء الحساب وتسجيل الدخول.');
        await loadProfile();
      } else {
        setMessage('تم إنشاء الحساب. تحقق من بريدك الإلكتروني لتأكيده.');
      }
    } catch (e: any) { setError(e.message || 'تعذر إنشاء الحساب.'); }
    finally { setBusy(false); }
  }

  async function saveProfile() {
    setBusy(true); setError(''); setMessage('');
    try {
      const { data } = await supabase.auth.getUser();
      if (!data.user) throw new Error('انتهت الجلسة. سجّل الدخول مجددًا.');
      const { error } = await supabase.from('profiles').upsert({
        id: data.user.id,
        business_name: businessName,
        business_description: businessDescription,
        products_services: productsServices,
        target_audience: targetAudience,
      });
      if (error) throw error;
      setMessage('تم حفظ بيانات النشاط التجاري.');
    } catch (e: any) { setError(e.message || 'تعذر حفظ البيانات.'); }
    finally { setBusy(false); }
  }

  async function signOut() {
    setBusy(true); setError(''); setMessage('');
    const { error } = await supabase.auth.signOut();
    if (error) setError(error.message);
    else {
      setUserEmail('');
      setBusinessName(''); setBusinessDescription('');
      setProductsServices(''); setTargetAudience('');
      setMessage('تم تسجيل الخروج.');
    }
    setBusy(false);
  }

  return (
    <Screen>
      <Heading>الحساب</Heading>
      {userEmail ? (
        <>
          <Card>
            <Text style={{ color: Colors.primary, textAlign: 'right', fontWeight: '800' }}>الحساب متصل</Text>
            <Muted>{userEmail}</Muted>
          </Card>
          <Card>
            <Heading>بيانات النشاط التجاري</Heading>
            <Field label="اسم النشاط" value={businessName} onChangeText={setBusinessName} />
            <Field label="وصف النشاط" value={businessDescription} onChangeText={setBusinessDescription} multiline />
            <Field label="المنتجات أو الخدمات" value={productsServices} onChangeText={setProductsServices} multiline />
            <Field label="الجمهور المستهدف" value={targetAudience} onChangeText={setTargetAudience} />
            <ActionButton title="حفظ البيانات" onPress={saveProfile} loading={busy} />
          </Card>
          <ActionButton title="تسجيل الخروج" onPress={signOut} secondary disabled={busy} />
        </>
      ) : (
        <Card>
          <Heading>تسجيل الدخول</Heading>
          <Field label="البريد الإلكتروني" value={email} onChangeText={setEmail}
            keyboardType="email-address" autoCapitalize="none" />
          <Field label="كلمة المرور" value={password} onChangeText={setPassword} secureTextEntry />
          <ActionButton title="دخول" onPress={signIn} loading={busy} />
          <ActionButton title="إنشاء حساب جديد" onPress={signUp} secondary disabled={busy} />
          <Muted>إذا كان تأكيد البريد مفعّلًا، ستحتاج إلى تأكيد بريدك قبل تسجيل الدخول.</Muted>
        </Card>
      )}
      {!!message && <Text style={{ color: Colors.primary, textAlign: 'right' }}>{message}</Text>}
      {!!error && <ErrorText>{error}</ErrorText>}
    </Screen>
  );
}
