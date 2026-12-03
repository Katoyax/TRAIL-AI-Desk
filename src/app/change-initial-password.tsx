import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { TextInput, View } from 'react-native';
import { ActionButton, FormField } from '../components/ui-controls';
import { LoginLayout } from '../components/login-layout';
import { changeInitialPassword, signOut, useSession } from '../services/auth';

// Requires a newly provisioned Student or manager to replace the temporary password before protected use.
export default function ChangeInitialPasswordScreen() {
  const session = useSession();
  const temporaryPasswordInput = useRef<TextInput>(null);
  const newPasswordInput = useRef<TextInput>(null);
  const confirmPasswordInput = useRef<TextInput>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPasswords, setShowNewPasswords] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const signInPath = session?.user.role === 'knowledge_manager' ? '/staff-login' : '/';

  const handleChangePassword = async () => {
    if (loading) return;
    if (!currentPassword) { setError('Enter the temporary password used to sign in.'); return; }
    if (password.length < 12 || password.length > 128) { setError('Use a new password between 12 and 128 characters.'); return; }
    if (password === currentPassword) { setError('Choose a new password that differs from the temporary password.'); return; }
    if (confirmPassword !== password) { setError('The new passwords do not match.'); return; }
    setLoading(true);
    setError('');
    try {
      await changeInitialPassword(currentPassword, password, confirmPassword);
      router.replace(signInPath);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The password could not be changed.');
    } finally {
      setLoading(false);
    }
  };

  if (!session || session.demo ||
      !['student', 'knowledge_manager'].includes(session.user.role) ||
      !session.user.mustChangePassword) return null;

  const handleReturnToSignIn = () => {
    signOut();
    router.replace(signInPath);
  };

  return (
    <LoginLayout
      portalLabel={session.user.role === 'knowledge_manager' ? 'STAFF ACCOUNT SECURITY' : 'STUDENT ACCOUNT SECURITY'}
      title="Change your temporary password"
      description="Create a private password before opening your workspace. Completing this step invalidates every session created with the temporary credential."
      email={session.user.email}
      password={currentPassword}
      emailEditable={false}
      emailLabel="Registered email"
      passwordLabel="Temporary password"
      onEmailChange={() => {}}
      onPasswordChange={(value) => { setCurrentPassword(value); setError(''); }}
      onSubmit={handleChangePassword}
      onPasswordSubmitEditing={() => newPasswordInput.current?.focus()}
      submitLabel="Change password and sign in again"
      loading={loading}
      error={error}
      alternatePrompt="Need to stop?"
      alternateAction="Return to sign in"
      alternateAccessibilityLabel={`Sign out and return to ${session.user.role === 'knowledge_manager' ? 'Staff' : 'Student'} Login`}
      onAlternatePress={handleReturnToSignIn}
      passwordInputRef={temporaryPasswordInput}
      inputIdPrefix="initial-password-change"
      footerText="Your new password is stored only as a secure hash."
      formFields={(
        <View>
          <FormField label="New password"
            inputRef={newPasswordInput}
            accessibilityLabel="New password"
            value={password}
            onChangeText={(value) => { setPassword(value); setError(''); }}
            editable={!loading}
            secureTextEntry={!showNewPasswords}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            maxLength={128}
            returnKeyType="next"
            onSubmitEditing={() => confirmPasswordInput.current?.focus()}
           
           />

          <FormField label="Confirm new password"
            inputRef={confirmPasswordInput}
            accessibilityLabel="Confirm new password"
            value={confirmPassword}
            onChangeText={(value) => { setConfirmPassword(value); setError(''); }}
            editable={!loading}
            secureTextEntry={!showNewPasswords}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            maxLength={128}
            returnKeyType="go"
            onSubmitEditing={() => { void handleChangePassword(); }}
           
           />

          <ActionButton label={showNewPasswords ? 'Hide new passwords' : 'Reveal new passwords'} accessibilityLabel={showNewPasswords ? 'Hide new passwords' : 'Reveal new passwords'} disabled={loading} onPress={() => setShowNewPasswords((visible) => !visible)} variant="secondary" />
        </View>
      )}
    />
  );
}
