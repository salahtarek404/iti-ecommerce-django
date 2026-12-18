const messageBox = document.getElementById('message');
const messageCount = document.getElementById('message-count');

if (messageBox && messageCount) {
    messageBox.maxLength = 300;
    messageBox.addEventListener('input', () => {
        messageCount.textContent = messageBox.value.length;
    });
}
