class GreetController {

    async greet(req, res) {
        return res.json({
            success: false,
            message: "Hello from Living Sprite team! 🎉🫶✨✨"
        })
    }

}

export default GreetController