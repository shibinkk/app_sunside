const fs = require('fs');
let code = fs.readFileSync('screens/ProfileScreen.tsx', 'utf8');

// 1. Update CustomSwitch signature and styles
code = code.replace(
  'const CustomSwitch = ({ value, onValueChange }: { value: boolean, onValueChange: (val: boolean) => void }) => {',
  `const CustomSwitch = ({ value, onValueChange, isDarkMode }: { value: boolean, onValueChange: (val: boolean) => void, isDarkMode?: boolean }) => {\n    const styles = getStyles(isDarkMode || false);`
);

// 2. Update CustomSwitch background colors
code = code.replace(
  /outputRange: \['rgb\(131, 131, 131\)', 'rgb\(0, 218, 80\)'\]/g,
  `outputRange: isDarkMode ? ['#333333', '#ccff00'] : ['rgb(131, 131, 131)', 'rgb(0, 218, 80)']`
);

// 3. Update CustomSwitch checkmark color
code = code.replace(
  '<Path fill="#00DA50"',
  `<Path fill={isDarkMode ? '#000' : '#00DA50'} `
);

// 4. Update ProfileScreen styles declaration
code = code.replace(
  'const [isImagePickerModalVisible, setImagePickerModalVisible] = useState(false);',
  `const [isImagePickerModalVisible, setImagePickerModalVisible] = useState(false);\n    const styles = getStyles(isDarkMode);`
);

// 5. Update language/animal modals to use dynamic background
code = code.replace(
  /<SafeAreaView style={{ flex: 1, backgroundColor: '#FFF' }}>/g,
  `<SafeAreaView style={{ flex: 1, backgroundColor: isDarkMode ? '#111' : '#FFF' }}>`
);

// 6. Replace Ionicons colors in ProfileScreen
code = code.replace(/color="#000"/g, 'color={isDarkMode ? "#FFF" : "#000"}');
code = code.replace(/color="#CCC"/g, 'color={isDarkMode ? "#666" : "#CCC"}');

// 7. Update StyleSheet.create to getStyles
code = code.replace('const styles = StyleSheet.create({', 'const getStyles = (isDarkMode: boolean) => StyleSheet.create({');

// 8. Replace colors inside getStyles
const replacements = [
  { search: "backgroundColor: '#F5F5F7'", replace: "backgroundColor: isDarkMode ? '#111111' : '#F5F5F7'" },
  { search: "backgroundColor: '#FFF'", replace: "backgroundColor: isDarkMode ? '#1C1C1E' : '#FFF'" },
  { search: "color: '#000'", replace: "color: isDarkMode ? '#FFF' : '#000'" },
  { search: "color: '#666'", replace: "color: isDarkMode ? '#AAA' : '#666'" },
  { search: "color: '#333'", replace: "color: isDarkMode ? '#AAA' : '#333'" },
  { search: "backgroundColor: '#F0F0F0'", replace: "backgroundColor: isDarkMode ? '#2C2C2E' : '#F0F0F0'" },
  { search: "borderColor: '#EAEAEA'", replace: "borderColor: isDarkMode ? '#2C2C2E' : '#EAEAEA'" },
  { search: "borderBottomColor: '#F0F0F0'", replace: "borderBottomColor: isDarkMode ? '#2C2C2E' : '#F0F0F0'" },
  { search: "backgroundColor: '#000000ff'", replace: "backgroundColor: isDarkMode ? '#ccff00' : '#000000ff'" },
  { search: "color: '#FFF'", replace: "color: isDarkMode ? '#000' : '#FFF'" },
  { search: "backgroundColor: '#F5F5F5'", replace: "backgroundColor: isDarkMode ? '#2C2C2E' : '#F5F5F5'" },
  { search: "borderColor: '#FFF'", replace: "borderColor: isDarkMode ? '#111111' : '#FFF'" },
  { search: "color: '#00c534ff'", replace: "color: isDarkMode ? '#ccff00' : '#00c534ff'" },
  { search: "backgroundColor: '#00c534ff'", replace: "backgroundColor: isDarkMode ? '#ccff00' : '#00c534ff'" },
  { search: "backgroundColor: '#E0E0E0'", replace: "backgroundColor: isDarkMode ? '#333' : '#E0E0E0'" },
  { search: "backgroundColor: '#00DA50'", replace: "backgroundColor: isDarkMode ? '#ccff00' : '#00DA50'" },
];

let stylesIndex = code.indexOf('const getStyles');
if (stylesIndex !== -1) {
  let before = code.substring(0, stylesIndex);
  let after = code.substring(stylesIndex);
  
  replacements.forEach(r => {
    // Only replace inside the styles declaration
    after = after.split(r.search).join(r.replace);
  });
  
  // Special handling for the save button text to ensure it stays dark when active in dark mode
  // But actually the script above replaces color: '#FFF' to color: isDarkMode ? '#000' : '#FFF'
  // Which is perfect for editProfileSaveBtnText, newCheckCircleFilled ionicons, etc.
  
  code = before + after;
}

// 9. Update CustomSwitch call inside ProfileScreen to pass isDarkMode
code = code.replace(
  '<CustomSwitch\n                                value={isDarkMode}\n                                onValueChange={setIsDarkMode}\n                            />',
  '<CustomSwitch\n                                value={isDarkMode}\n                                onValueChange={setIsDarkMode}\n                                isDarkMode={isDarkMode}\n                            />'
);
code = code.replace(
  '<CustomSwitch\n                                value={isNotificationsEnabled}\n                                onValueChange={setIsNotificationsEnabled}\n                            />',
  '<CustomSwitch\n                                value={isNotificationsEnabled}\n                                onValueChange={setIsNotificationsEnabled}\n                                isDarkMode={isDarkMode}\n                            />'
);

fs.writeFileSync('screens/ProfileScreen.tsx', code);
console.log('Migration done!');
