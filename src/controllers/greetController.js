class GreetController {
    async greet(req, res) {
        return res.json({
            success: true,
            message: "Hello from Living Sprite team! 🎉🫶✨✨"
        })
    }

}

export default GreetController