import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable } from 'react-native';
import { AppText as Text } from '../components/app-text';
import { DeskForm, FormButton, formStyles as styles } from '../components/desk-form';
import { FormField } from '../components/ui-controls';
import { forgotManagerPassword, forgotPassword, hasConfiguredApi, validEmail } from '../services/auth';

// Shows Student recovery or an accurate Staff recovery limitation without exposing account eligibility.
export default function ForgotPasswordScreen() {
  const params = useLocalSearchParams<{ accountType?: string }>();
  const accountType = Array.isArray(params.accountType) ? params.accountType[0] : params.accountType;
  const isKnowledgeManagerRequest = accountType === 'knowledge_manager';
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const submit = async () => {
    if (loading) {
      return;
    }

    if (!validEmail(email)) {
      setError('Enter a valid registered email address.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const result = await (isKnowledgeManagerRequest ? forgotManagerPassword(email) : forgotPassword(email));
      setMessage(result.message);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Unable to request password reset. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <DeskForm
      title={isKnowledgeManagerRequest ? 'Knowledge-Base Manager password assistance' : 'Forgot password?'}
      description={isKnowledgeManagerRequest ? 'Knowledge-Base Managers: enter your registered Staff email. An Admin will review eligible requests after independent identity verification.' : 'Students: enter your registered email. An Admin will review eligible password-assistance requests.'}
      backHref={isKnowledgeManagerRequest ? '/staff-login' : '/'}
    >
      {message ? (
        <Text accessibilityRole="alert" style={styles.success}>
          {message}
        </Text>
      ) : (
        <>
          <FormField
            label="Registered email"
            accessibilityLabel="Registered email"
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              setError('');
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            style={styles.input}
            placeholder="Enter your email"
            editable={!loading}
            onSubmitEditing={submit}
          />
          {!hasConfiguredApi && (
            <Text style={styles.hint}>
              Connect to the TRAIL service to submit a password reset request.
            </Text>
          )}
          {error && (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          )}
          <FormButton
            label={loading ? 'Submitting request...' : 'Request Password Reset'}
            onPress={submit}
            loading={loading}
          />
        </>
      )}
      <Pressable
        accessibilityRole="button"
        onPress={() => router.replace(isKnowledgeManagerRequest ? '/staff-login' : '/')}
      >
        <Text style={styles.link}>Back to sign in</Text>
      </Pressable>
    </DeskForm>
  );
}
